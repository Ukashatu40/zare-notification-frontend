import { z } from 'zod';

/*
 * Response shapes, mirrored from what the backend actually returns (checked
 * against a running instance). Keys stay snake_case exactly as sent; the one
 * exception is consent status, which the server sends in camelCase.
 */

export const CHANNELS = ['sms', 'email', 'push', 'whatsapp', 'in_app'] as const;
export type Channel = (typeof CHANNELS)[number];
export const channel = z.enum(CHANNELS);

const nullableString = z.string().nullable();
const iso = z.string();

export const tokenPair = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  token_type: z.string().optional(),
  expires_in: z.number().optional(),
});

export const meta = z.object({
  total: z.number(),
  page: z.number(),
  limit: z.number(),
  total_pages: z.number().optional(),
});
export type Meta = z.infer<typeof meta>;

/* -------------------------------------------------------------------- users */

// Deliberately no phone/email: the backend never sends contact details on this list.
export const userSummary = z.object({
  id: z.string(),
  name: z.string(),
  market: z.string(),
  language: z.string(),
  account_type: z.string(),
  is_active: z.boolean(),
  created_at: iso,
});
export type UserSummary = z.infer<typeof userSummary>;

export const userList = z.object({ data: z.array(userSummary), meta });

/* --------------------------------------------------------------------- me */

// The end user's own profile (GET /me). Phone/email arrive already masked
// server-side (e.g. "+91XXXX0720") — the client never sees the full value.
export const myProfile = z.object({
  id: z.string(),
  name: z.string(),
  market: z.string(),
  language: z.string(),
  phone: z.string(),
  email: z.string(),
});
export type MyProfile = z.infer<typeof myProfile>;

export const otpRequestResult = z.object({
  request_id: z.string(),
  expires_in_seconds: z.number(),
  resend_after_seconds: z.number(),
});
export type OtpRequestResult = z.infer<typeof otpRequestResult>;

/* ------------------------------------------------------------------ system */

export const health = z.object({
  status: z.string(),
  timestamp: iso,
  uptime: z.number(),
  version: z.string().optional(),
  components: z.record(
    z.string(),
    z.object({ status: z.string(), responseTimeMs: z.number().optional() }).loose(),
  ),
});
export type Health = z.infer<typeof health>;

/* --------------------------------------------------------------- analytics */

export const realtime = z.object({
  delivered_last_hour: z.number(),
  failed_last_hour: z.number(),
  capped_last_hour: z.number(),
  dnd_blocked_last_hour: z.number(),
  delivery_rate_last_hour: z.number(),
});

const rateRow = z.object({ sent: z.number(), delivered: z.number(), rate: z.number() });
export const deliveryRates = z.object({
  period: z.object({ start: iso, end: iso }),
  summary: z.object({
    total_sent: z.number(),
    total_delivered: z.number(),
    total_read: z.number(),
    overall_delivery_rate: z.number(),
    overall_read_rate: z.number(),
  }),
  by_channel: z.record(z.string(), rateRow),
  by_priority: z.record(z.string(), rateRow.extend({ p99_latency_ms: z.number().optional() })),
});
export type DeliveryRates = z.infer<typeof deliveryRates>;

export const channelPerformance = z.array(
  z.object({
    channel: z.string(),
    provider: z.string(),
    sent: z.number(),
    delivered: z.number(),
    failed: z.number(),
    delivery_rate: z.number(),
    avg_latency_ms: z.number(),
    cost_paisa: z.number(),
    circuit_breaker_trips: z.number(),
  }),
);
export type ChannelPerformance = z.infer<typeof channelPerformance>[number];

export const optOutTrends = z.array(
  z.object({ date: z.string(), opt_outs: z.number(), opt_ins: z.number() }),
);

/* ----------------------------------------------------------- notifications */

export const stateHistoryEntry = z.object({
  status: z.string(),
  from_status: nullableString.optional(),
  timestamp: iso,
  actor: z.string().optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});
export type StateHistoryEntry = z.infer<typeof stateHistoryEntry>;

export const notificationDetail = z.object({
  notification_id: z.string(),
  event_type: z.string(),
  user_id: z.string(),
  user_name: nullableString.optional(),
  channel: z.string(),
  priority: z.number(),
  status: z.string(),
  template_id: nullableString.optional(),
  provider: nullableString.optional(),
  external_id: nullableString.optional(),
  delivery_attempts: z.number().optional(),
  rendered_content: z.record(z.string(), z.unknown()).nullable().optional(),
  state_history: z.array(stateHistoryEntry),
  compliance: z
    .object({
      dnd_checked: z.boolean().optional(),
      dnd_result: nullableString.optional(),
      classification: nullableString.optional(),
      regulatory_override: z.boolean().optional(),
      frequency_cap_checked: z.boolean().optional(),
      frequency_cap_result: nullableString.optional(),
    })
    .loose()
    .optional(),
  cost_paisa: z.number().nullable().optional(),
  correlation_id: nullableString.optional(),
  created_at: iso,
  delivered_at: nullableString.optional(),
  latency_ms: z.number().nullable().optional(),
});
export type NotificationDetail = z.infer<typeof notificationDetail>;

export const userNotifications = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      event_type: z.string(),
      channel: z.string(),
      status: z.string(),
      priority: z.number(),
      created_at: iso,
      delivered_at: nullableString.optional(),
      read_at: nullableString.optional(),
    }),
  ),
  meta,
});
export type UserNotification = z.infer<typeof userNotifications>['data'][number];

/* --------------------------------------------------------------------- DLQ */

export const FAILURE_CLASSES = ['TRANSIENT', 'PERMANENT', 'CONFIGURATION'] as const;

export const dlqList = z.object({
  data: z.array(
    z.object({
      id: z.string(),
      notification_id: z.string(),
      failure_reason: z.string(),
      last_error: nullableString.optional(),
      failure_class: z.string().nullable().optional(),
      retry_count: z.number(),
      resolved: z.boolean(),
      created_at: iso,
      notification: z
        .object({
          event_type: z.string(),
          channel: z.string(),
          user_id: z.string(),
          priority: z.number(),
        })
        .nullable()
        .optional(),
    }),
  ),
  meta,
});
export type DlqEntry = z.infer<typeof dlqList>['data'][number];

/* ------------------------------------------------------------- preferences */

const channelFlags = z.record(z.string(), z.boolean());

export const preferences = z.object({
  user_id: z.string(),
  global_preferences: z
    .object({
      quiet_hours: z
        .object({ start: z.string(), end: z.string(), timezone: z.string() })
        .nullable()
        .optional(),
      language: z.string().nullable().optional(),
      digest_mode: z.string().nullable().optional(),
    })
    .loose(),
  category_preferences: z.array(
    z
      .object({
        category: z.string(),
        event_type: z.string().nullable().optional(),
        channels: channelFlags,
        digest_mode: z.string().nullable().optional(),
      })
      .loose(),
  ),
});
export type Preferences = z.infer<typeof preferences>;

/* ----------------------------------------------------------------- consent */

export const CONSENT_TYPES = ['OPT_IN', 'OPT_OUT', 'WHATSAPP_OPT_IN', 'WHATSAPP_OPT_OUT'] as const;
export type ConsentType = (typeof CONSENT_TYPES)[number];

// camelCase on purpose: this endpoint does not go through the snake_case serializer.
export const consentStatus = z.object({
  user_id: z.string(),
  channels: z.array(
    z.object({
      channel: z.string(),
      status: z.enum(['granted', 'withdrawn', 'none']),
      consentType: nullableString,
      consentRecordId: nullableString,
      since: nullableString,
    }),
  ),
});
export type ConsentStatus = z.infer<typeof consentStatus>;

export const consentRecord = z.object({
  id: z.string(),
  user_id: z.string(),
  channel: z.string(),
  consent_type: z.string(),
  consent_text: z.string(),
  ip_address: nullableString.optional(),
  user_agent: nullableString.optional(),
  granted: z.boolean(),
  granted_at: iso,
});
export type ConsentRecord = z.infer<typeof consentRecord>;

export const consentHistory = z.object({ data: z.array(consentRecord), meta });

/* ------------------------------------------------------------------- audit */

export const smsAudit = z.object({
  period: z.object({ start: iso, end: iso }),
  summary: z.object({ total_sms: z.number(), sent_without_dnd_check: z.number() }),
  data: z.array(
    z.object({
      id: z.string(),
      user_id: z.string(),
      event_type: z.string(),
      classification: nullableString.optional(),
      status: z.string(),
      provider: nullableString.optional(),
      created_at: iso,
      dnd_checked: z.boolean(),
      dnd_result: nullableString.optional(),
      regulatory_override: z.boolean().optional(),
      latency_ms: z.number().nullable().optional(),
    }),
  ),
  meta,
});

export const promoAudit = z.object({
  period: z.object({ start: iso, end: iso }),
  summary: z.object({
    total_promotional: z.number(),
    with_consent: z.number(),
    without_consent: z.number(),
  }),
  data: z.array(
    z.object({
      id: z.string(),
      user_id: z.string(),
      event_type: z.string(),
      channel: z.string(),
      status: z.string(),
      created_at: iso,
      consent_record_id: nullableString.optional(),
      consent_missing: z.boolean(),
    }),
  ),
  meta,
});

/* ------------------------------------------------------- preview / ingest */

export const preview = z.object({
  user_id: z.string(),
  event_type: z.string(),
  classification: z.string().optional(),
  template_id: z.string().nullable().optional(),
  channels: z.array(
    z.object({
      channel: z.string(),
      enabled: z.boolean(),
      // A channel with no template for this event renders null, not an omitted key.
      subject: z.string().nullable().optional(),
      title: z.string().nullable().optional(),
      body: z.string().nullable().optional(),
      renderError: z.string().nullable().optional(),
    }),
  ),
});
export type Preview = z.infer<typeof preview>;

export const ingestAccepted = z.object({
  notification_id: z.string(),
  event_id: z.string(),
  status: z.string(),
  channels_targeted: z.array(z.string()),
  estimated_delivery_ms: z.number().optional(),
  created_at: iso,
});
export type IngestAccepted = z.infer<typeof ingestAccepted>;

export const anything = z.unknown();
