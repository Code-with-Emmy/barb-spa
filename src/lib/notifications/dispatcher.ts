export type NotificationEventType =
  | 'booking_confirmed'
  | 'booking_reminder'
  | 'review_request'
  | 'refund_processed';

export type NotificationChannel = 'in_app' | 'email' | 'sms' | 'whatsapp';

export type NotificationConsent = {
  marketingOptIn: boolean;
  smsOptIn: boolean;
  whatsappOptIn: boolean;
};

export function isChannelAllowedForEvent(input: {
  eventType: NotificationEventType | string;
  channel: NotificationChannel;
  consent: NotificationConsent;
}): boolean {
  // In-app transactional notifications are always allowed
  if (input.channel === 'in_app' || input.channel === 'email') {
    return true;
  }
  if (input.channel === 'sms') {
    return input.consent.smsOptIn;
  }
  if (input.channel === 'whatsapp') {
    return input.consent.whatsappOptIn;
  }
  return false;
}

export function renderNotificationTemplate(
  eventType: NotificationEventType,
  vars: {
    bookingReference: string;
    providerName: string;
    serviceName: string;
    whenLagos?: string;
    amountNgn?: string;
  },
): { title: string; body: string } {
  switch (eventType) {
    case 'booking_confirmed':
      return {
        title: `Booking Confirmed — ${vars.bookingReference}`,
        body: `Your ${vars.serviceName} appointment with ${vars.providerName}${vars.whenLagos ? ` on ${vars.whenLagos} (WAT)` : ''} is confirmed.`,
      };
    case 'booking_reminder':
      return {
        title: `Upcoming Appointment Reminder`,
        body: `Reminder: ${vars.serviceName} with ${vars.providerName}${vars.whenLagos ? ` at ${vars.whenLagos} (WAT)` : ''}. Ref: ${vars.bookingReference}.`,
      };
    case 'review_request':
      return {
        title: `How was your visit to ${vars.providerName}?`,
        body: `Share a verified review for ${vars.serviceName} (${vars.bookingReference}) in your Barb Spa account.`,
      };
    case 'refund_processed':
      return {
        title: `Refund Processed — ${vars.bookingReference}`,
        body: `A refund${vars.amountNgn ? ` of ${vars.amountNgn}` : ''} has been processed for ${vars.bookingReference}.`,
      };
  }
}

export function computeNextRetryDelayMs(retryCount: number): number {
  // Exponential backoff: 1m, 4m, 16m capped at 60m
  return Math.min(60 * 60_000, Math.pow(4, Math.max(0, retryCount)) * 60_000);
}
