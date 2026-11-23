import type { AuctionStatus } from '@/api/types';
import { Text, type TextVariant } from '@/components/ui/text';
import { formatDateTime, formatDuration, useCountdown } from '@/lib/time';

/** "Ends in 3h 12m" / "Starts in …" / "Ended 19 Nov, 9:19 am", driven by the server clock. */
export function Countdown({
  status,
  startsAt,
  endsAt,
  variant = 'caption',
}: {
  status: AuctionStatus;
  startsAt: string;
  endsAt: string;
  variant?: TextVariant;
}) {
  const target = status === 'SCHEDULED' ? startsAt : status === 'ACTIVE' ? endsAt : null;
  const left = useCountdown(target);

  if (!target) return <Text variant={variant} tone="textSecondary">Ended {formatDateTime(endsAt)}</Text>;
  if (left <= 0)
    return (
      <Text variant={variant} tone="warning">
        {status === 'SCHEDULED' ? 'Starting…' : 'Closing…'}
      </Text>
    );
  const urgent = status === 'ACTIVE' && left < 60 * 60 * 1000;
  return (
    <Text variant={variant} tone={urgent ? 'danger' : 'textSecondary'} style={{ fontVariant: ['tabular-nums'] }}>
      {status === 'SCHEDULED' ? 'Starts in ' : 'Ends in '}
      {formatDuration(left)}
    </Text>
  );
}
