/*
 * Every text of the device management views, in English, grouped by area. A host passes translations as `MgmtMessagesInput` (a group may
 * be partial) to `MgmtTextProvider` or to a view's `messages` prop, or builds the whole set from its dictionary with `mgmtMessagesFrom`.
 * `{name}` placeholders are filled by the view (`fill` in ../format).
 */

export const MGMT_MESSAGES = {
  common: {
    loading: 'Loading…',
    refresh: 'Read again',
    retry: 'Try again',
    none: '—',
    readAt: 'Read from the device at {time}',
    unknownError: 'Something went wrong: {message}',
  },
  panel: {
    label: 'Device status',
    status: 'Status',
    logs: 'Logs',
    diagnostics: 'Diagnostics',
  },
  unavailable: {
    none: 'This device does not report its status, logs or diagnostics. Only Roltek devices that are managed over MQTT do.',
    missing: 'This device cannot be managed over MQTT: it does not report {missing}. Update its firmware.',
    noRead: 'You cannot ask this device for its status.',
  },
  status: {
    points: 'Values',
    pointsHint: 'What the device reads now. The same values arrive as telemetry when they change.',
    noPoints: 'The device reported no values.',
    alarms: 'Active alarms',
    noAlarms: 'No active alarms.',
    alarmSince: 'for {duration}',
    jobs: 'Running jobs',
    noJobs: 'No jobs are running.',
    job: 'Job',
    command: 'Command',
    state: 'State',
    progress: 'Progress',
    started: 'Started',
    confirmBy: 'Confirm by {time}',
    refreshJob: 'Read this job again',
    cancelJob: 'Cancel',
    cancelTitle: 'Cancel this job?',
    cancelBody: 'The device stops {command} if it still can. Some jobs cannot be stopped once they reach a certain point; the device then says so.',
    cancelConfirm: 'Cancel the job',
    keep: 'Keep it running',
    cancelled: 'The device cancelled the job.',
  },
  jobState: {
    running: 'Running',
    confirm_due: 'Waiting for confirmation',
    done: 'Done',
    failed: 'Failed',
    cancelled: 'Cancelled',
  },
  logs: {
    level: 'Lowest level',
    levelAll: 'Everything',
    levels: { debug: 'Debug', info: 'Info', warn: 'Warning', error: 'Error' },
    read: 'Read the log',
    more: 'Read newer lines',
    noMore: 'You have every line the device holds now.',
    truncated: 'The device dropped older lines before they were read.',
    empty: 'Read the device\'s log to see its lines here.',
    count: '{count} lines',
  },
  diagnostics: {
    read: 'Read diagnostics',
    empty: 'Read the device\'s diagnostics to see them here.',
    noValues: 'The device reported no diagnostics.',
  },
  errors: {
    device_offline: 'The device is offline. It answers once it is connected again.',
    no_answer: 'The device did not answer in time. Try again.',
    queue_full: 'The device has too many requests waiting. Try again shortly.',
    management_unavailable: 'This device cannot be managed over MQTT.',
    not_found: 'The device does not know this job any more.',
    device_busy: 'The device is busy. Try again shortly.',
    busy: 'The device cannot do that now.',
    device_bad_params: 'The device refused the request.',
    device_unsupported_method: 'The device does not support this.',
    device_internal: 'The device reported an error.',
    forbidden: 'You are not allowed to do this.',
    pending: 'The device has not answered yet. Read again in a moment.',
  },
};

export type MgmtMessages = typeof MGMT_MESSAGES;
type Deep<T> = { [K in keyof T]?: T[K] extends string ? string : Deep<T[K]> };
export type MgmtMessagesInput = Deep<MgmtMessages>;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

function merge<T>(base: T, over: unknown): T {
  if (!isObj(over)) return base;
  const out: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) continue;
    out[k] = isObj(v) && isObj(out[k]) ? merge(out[k], v) : v;
  }
  return out as T;
}

export function mergeMgmtMessages(...inputs: Array<MgmtMessagesInput | undefined>): MgmtMessages {
  return inputs.reduce<MgmtMessages>((acc, i) => merge(acc, i), MGMT_MESSAGES);
}

/** Every text as `group.key` with its English: a host's dictionary walk. */
export function flattenMgmtMessages(m: MgmtMessages = MGMT_MESSAGES): Record<string, string> {
  const out: Record<string, string> = {};
  const go = (v: unknown, prefix: string) => {
    if (typeof v === 'string') { out[prefix] = v; return; }
    if (isObj(v)) for (const [k, x] of Object.entries(v)) go(x, prefix ? `${prefix}.${k}` : k);
  };
  go(m, '');
  return out;
}

/** The whole set from a host's dictionary: `mgmtMessagesFrom((key, en) => t(\`iot_rpc.mgmt.${key}\`, en))`. */
export function mgmtMessagesFrom(translate: (key: string, english: string) => string): MgmtMessages {
  const go = (v: unknown, prefix: string): unknown => {
    if (typeof v === 'string') return translate(prefix, v);
    if (!isObj(v)) return v;
    const out: Record<string, unknown> = {};
    for (const [k, x] of Object.entries(v)) out[k] = go(x, prefix ? `${prefix}.${k}` : k);
    return out;
  };
  return go(MGMT_MESSAGES, '') as MgmtMessages;
}
