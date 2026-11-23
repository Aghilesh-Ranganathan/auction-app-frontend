import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Crypto from 'expo-crypto';
import { router } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { NetworkError } from '@/api/client';
import { browseApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import type { AuctionDetail } from '@/api/types';
import { Chip } from '@/components/ui/chips';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { confirm } from '@/lib/confirm';
import { errorMessage, isApiError } from '@/lib/errors';
import { formatMoney, fromPaise, toMoneyString, toPaise } from '@/lib/money';
import { useAuth } from '@/store/auth';

/**
 * Bid form. Follows the backend's bid flow:
 * one Idempotency-Key per bid attempt, reused for automatic retries after network errors so a timed-out
 * request can never create a duplicate bid; a new key only when the user bids a different amount.
 */
export function BidPanel({ auction }: { auction: AuctionDetail }) {
  const qc = useQueryClient();
  const status = useAuth((s) => s.status);
  const isAdmin = useAuth((s) => s.user?.role === 'ADMIN');
  const min = auction.minimumNextBid ?? auction.startingPrice;
  // null = follow the live minimum; a string = what the user typed or picked.
  const [custom, setCustom] = useState<string | null>(null);
  const input = custom ?? min;
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'danger'; text: string }>();
  const attempt = useRef<{ amount: string; key: string } | null>(null);

  const bid = useMutation({
    mutationFn: async (amount: string) => {
      if (attempt.current?.amount !== amount) attempt.current = { amount, key: Crypto.randomUUID() };
      return browseApi.placeBid(auction.id, amount, attempt.current.key);
    },
    retry: (count, err) => err instanceof NetworkError && count < 3,
    retryDelay: (n) => 1000 * 2 ** n,
    onSuccess: ({ data, meta }) => {
      attempt.current = null;
      setCustom(null);
      setFeedback({ tone: 'success', text: meta.replayed ? 'Your bid was already placed.' : `Bid of ${formatMoney(data.bid.amount)} placed. You're the highest bidder!` });
      qc.setQueryData<AuctionDetail>(qk.auction(auction.id), (old) =>
        old && {
          ...old,
          currentHighestBid: data.auction.currentHighestBid,
          minimumNextBid: data.auction.minimumNextBid,
          endsAt: data.auction.endsAt,
          bidCount: meta.replayed ? old.bidCount : old.bidCount + 1,
          isHighestBidder: true,
        },
      );
      void qc.invalidateQueries({ queryKey: qk.auction(auction.id) });
      void qc.invalidateQueries({ queryKey: qk.me.all });
    },
    onError: (err) => {
      // Network failure after retries: keep the key so tapping again with the same amount is still safe.
      if (!(err instanceof NetworkError)) attempt.current = null;
      if (isApiError(err, 'BID_TOO_LOW')) {
        const next = (err.details as { minimumNextBid?: string })?.minimumNextBid;
        setCustom(next ?? null);
        setFeedback({ tone: 'danger', text: `Someone bid higher. The minimum is now ${formatMoney(next ?? min)}.` });
      } else if (isApiError(err, 'BID_TOO_HIGH')) {
        setFeedback({ tone: 'danger', text: `That looks like a typo — the maximum allowed is ${formatMoney((err.details as { maximumBid?: string })?.maximumBid)}.` });
      } else if (err instanceof NetworkError) {
        setFeedback({ tone: 'danger', text: "We couldn't confirm your bid. Check your connection and tap Place bid again — you won't be charged twice." });
      } else {
        setFeedback({ tone: 'danger', text: errorMessage(err) });
      }
      void qc.invalidateQueries({ queryKey: qk.auction(auction.id) });
    },
  });

  if (status !== 'signedIn')
    return (
      <Card>
        <Text variant="label">Sign in to place a bid</Text>
        <Button title="Sign in" onPress={() => router.push('/login')} />
      </Card>
    );
  if (isAdmin)
    return (
      <Card>
        <Text tone="textSecondary">{"Admin accounts can't bid."}</Text>
      </Card>
    );

  const inc = toPaise(auction.minimumIncrement);
  const quick = [toPaise(min), toPaise(min) + inc, toPaise(min) + 5 * inc].map(fromPaise);
  const amount = toMoneyString(input);
  const tooLow = amount !== null && toPaise(amount) < toPaise(min);
  const inputError = input && !amount ? 'Enter an amount like 38500 or 38500.50' : tooLow ? `Minimum bid is ${formatMoney(min)}` : undefined;

  function submit() {
    if (!amount || tooLow) return;
    setFeedback(undefined);
    confirm(
      'Confirm your bid',
      `Bid ${formatMoney(amount, auction.currency)} on "${auction.product.name}"? Bids cannot be withdrawn.`,
      () => bid.mutate(amount),
      'Place bid',
    );
  }

  return (
    <Card>
      {auction.isHighestBidder ? (
        <Text variant="label" tone="success">
          {"You're the highest bidder. You can bid again once someone outbids you."}
        </Text>
      ) : null}
      <TextField
        label={`Your bid (min ${formatMoney(min, auction.currency)})`}
        value={input}
        onChangeText={setCustom}
        keyboardType="decimal-pad"
        error={inputError}
        editable={!auction.isHighestBidder}
      />
      <View style={styles.quick}>
        {quick.map((q) => (
          <Chip key={q} label={formatMoney(q)} selected={amount === q} onPress={() => setCustom(q)} />
        ))}
      </View>
      <Button
        title={bid.isPending ? 'Placing bid…' : `Place bid${amount ? ` · ${formatMoney(amount)}` : ''}`}
        onPress={submit}
        loading={bid.isPending}
        disabled={!amount || tooLow || auction.isHighestBidder}
      />
      {feedback ? <Text tone={feedback.tone}>{feedback.text}</Text> : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  quick: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
});
