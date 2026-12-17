const PEOPLE_API_BASE = 'https://people.googleapis.com/v1';

export class PeopleApiError extends Error {
  status: number;
  isAuthError: boolean;
  isForbidden: boolean;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'PeopleApiError';
    this.status = status;
    this.isAuthError = status === 401;
    this.isForbidden = status === 403;
  }
}

export interface GoogleContactField {
  value: string;
  type?: string;
}

export interface GoogleContactOrganization {
  name?: string;
  title?: string;
  department?: string;
}

export interface GooglePerson {
  resourceName: string;
  etag?: string;
  displayName: string;
  givenName: string;
  familyName: string;
  emails: GoogleContactField[];
  phones: GoogleContactField[];
  organization?: GoogleContactOrganization;
  addresses: Array<{ formattedValue: string; type?: string }>;
  birthday?: string;
  gender?: string;
  biography?: string;
  photoUrl?: string;
}

export interface GoogleContactInput {
  givenName: string;
  familyName: string;
  email?: string;
  phone?: string;
  organizationName?: string;
  jobTitle?: string;
  address?: string;
  notes?: string;
}

interface RawPerson {
  resourceName?: string;
  etag?: string;
  names?: Array<{
    displayName?: string;
    givenName?: string;
    familyName?: string;
  }>;
  emailAddresses?: Array<{ value?: string; formattedType?: string; type?: string }>;
  phoneNumbers?: Array<{ value?: string; formattedType?: string; type?: string }>;
  organizations?: Array<{ name?: string; title?: string; department?: string }>;
  addresses?: Array<{ formattedValue?: string; formattedType?: string; type?: string }>;
  birthdays?: Array<{
    date?: { year?: number; month?: number; day?: number };
    text?: string;
  }>;
  genders?: Array<{ formattedValue?: string; value?: string }>;
  biographies?: Array<{ value?: string }>;
  photos?: Array<{ url?: string; default?: boolean }>;
}

function formatBirthday(raw?: RawPerson['birthdays']): string | undefined {
  if (!raw || raw.length === 0) return undefined;
  const first = raw[0];
  if (first.text) return first.text;
  if (first.date) {
    const { year, month, day } = first.date;
    if (month && day) {
      return year
        ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
        : `${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }
  return undefined;
}

function normalizePerson(raw: RawPerson): GooglePerson {
  const primaryName = raw.names?.[0];
  const emails = (raw.emailAddresses || [])
    .filter((e) => Boolean(e.value))
    .map((e) => ({
      value: e.value as string,
      type: e.formattedType || e.type,
    }));
  const phones = (raw.phoneNumbers || [])
    .filter((p) => Boolean(p.value))
    .map((p) => ({
      value: p.value as string,
      type: p.formattedType || p.type,
    }));
  const org = raw.organizations?.[0];
  const addresses = (raw.addresses || [])
    .filter((a) => Boolean(a.formattedValue))
    .map((a) => ({
      formattedValue: a.formattedValue as string,
      type: a.formattedType || a.type,
    }));
  const photo = raw.photos?.find((p) => !p.default)?.url || raw.photos?.[0]?.url;

  const givenName = primaryName?.givenName || '';
  const familyName = primaryName?.familyName || '';
  const fallbackName =
    primaryName?.displayName ||
    [givenName, familyName].filter(Boolean).join(' ') ||
    emails[0]?.value ||
    phones[0]?.value ||
    'جهة اتصال بدون اسم';

  return {
    resourceName: raw.resourceName || '',
    etag: raw.etag,
    displayName: fallbackName,
    givenName,
    familyName,
    emails,
    phones,
    organization:
      org && (org.name || org.title || org.department)
        ? {
            name: org.name,
            title: org.title,
            department: org.department,
          }
        : undefined,
    addresses,
    birthday: formatBirthday(raw.birthdays),
    gender: raw.genders?.[0]?.formattedValue || raw.genders?.[0]?.value,
    biography: raw.biographies?.[0]?.value,
    photoUrl: photo,
  };
}

async function peopleFetch<T>(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<T> {
  const res = await fetch(`${PEOPLE_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init?.headers || {}),
    },
  });

  if (!res.ok) {
    let message = `تعذر إتمام الطلب (${res.status})`;
    try {
      const errData = (await res.json()) as {
        error?: { message?: string; status?: string };
      };
      if (errData?.error?.message) {
        message = errData.error.message;
      }
    } catch {
      // ignore JSON parse failure
    }
    throw new PeopleApiError(message, res.status);
  }

  if (res.status === 204) {
    return {} as T;
  }

  return (await res.json()) as T;
}

function buildPersonPayload(input: GoogleContactInput) {
  return {
    names: [
      {
        givenName: input.givenName.trim(),
        familyName: input.familyName.trim(),
      },
    ],
    emailAddresses: input.email?.trim()
      ? [{ value: input.email.trim(), type: 'work' }]
      : [],
    phoneNumbers: input.phone?.trim()
      ? [{ value: input.phone.trim(), type: 'mobile' }]
      : [],
    organizations:
      input.organizationName?.trim() || input.jobTitle?.trim()
        ? [
            {
              name: input.organizationName?.trim() || undefined,
              title: input.jobTitle?.trim() || undefined,
            },
          ]
        : [],
    addresses: input.address?.trim()
      ? [{ formattedValue: input.address.trim(), type: 'work' }]
      : [],
    biographies: input.notes?.trim()
      ? [{ value: input.notes.trim(), contentType: 'TEXT_PLAIN' }]
      : [],
  };
}

export async function fetchMyGoogleProfile(
  accessToken: string,
): Promise<GooglePerson> {
  const fields =
    'names,emailAddresses,phoneNumbers,organizations,addresses,birthdays,genders,photos';
  const raw = await peopleFetch<RawPerson>(
    `/people/me?personFields=${encodeURIComponent(fields)}`,
    accessToken,
  );
  return normalizePerson(raw);
}

export async function fetchMyConnections(
  accessToken: string,
  pageSize = 100,
): Promise<{ contacts: GooglePerson[]; totalItems: number }> {
  const fields =
    'names,emailAddresses,phoneNumbers,organizations,addresses,biographies,photos';
  const data = await peopleFetch<{
    connections?: RawPerson[];
    totalItems?: number;
  }>(
    `/people/me/connections?personFields=${encodeURIComponent(fields)}&pageSize=${pageSize}&sortOrder=FIRST_NAME_ASCENDING`,
    accessToken,
  );
  const contacts = (data.connections || []).map(normalizePerson);
  return {
    contacts,
    totalItems: data.totalItems ?? contacts.length,
  };
}

export async function fetchOtherContacts(
  accessToken: string,
  pageSize = 100,
): Promise<GooglePerson[]> {
  const readMask = 'names,emailAddresses,phoneNumbers,photos';
  const data = await peopleFetch<{ otherContacts?: RawPerson[] }>(
    `/otherContacts?readMask=${encodeURIComponent(readMask)}&pageSize=${pageSize}`,
    accessToken,
  );
  return (data.otherContacts || []).map(normalizePerson);
}

export async function fetchDirectoryPeople(
  accessToken: string,
  query: string,
): Promise<GooglePerson[]> {
  const readMask = 'names,emailAddresses,phoneNumbers,organizations,photos';
  const sources =
    'sources=DIRECTORY_SOURCE_TYPE_DOMAIN_PROFILE&sources=DIRECTORY_SOURCE_TYPE_DOMAIN_CONTACT';
  const trimmed = query.trim();
  const path = trimmed
    ? `/people:searchDirectoryPeople?query=${encodeURIComponent(trimmed)}&readMask=${encodeURIComponent(readMask)}&${sources}&pageSize=50`
    : `/people:listDirectoryPeople?readMask=${encodeURIComponent(readMask)}&${sources}&pageSize=50`;

  const data = await peopleFetch<{ people?: RawPerson[] }>(path, accessToken);
  return (data.people || []).map(normalizePerson);
}

export async function createGoogleContact(
  accessToken: string,
  input: GoogleContactInput,
): Promise<GooglePerson> {
  const fields =
    'names,emailAddresses,phoneNumbers,organizations,addresses,biographies,photos';
  const raw = await peopleFetch<RawPerson>(
    `/people:createContact?personFields=${encodeURIComponent(fields)}`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(buildPersonPayload(input)),
    },
  );
  return normalizePerson(raw);
}

export async function updateGoogleContact(
  accessToken: string,
  resourceName: string,
  etag: string | undefined,
  input: GoogleContactInput,
): Promise<GooglePerson> {
  const updateFields =
    'names,emailAddresses,phoneNumbers,organizations,addresses,biographies';
  const personFields =
    'names,emailAddresses,phoneNumbers,organizations,addresses,biographies,photos';

  const bodyPayload = {
    ...(etag ? { etag } : {}),
    ...buildPersonPayload(input),
  };

  const raw = await peopleFetch<RawPerson>(
    `/${resourceName}:updateContact?updatePersonFields=${encodeURIComponent(updateFields)}&personFields=${encodeURIComponent(personFields)}`,
    accessToken,
    {
      method: 'PATCH',
      body: JSON.stringify(bodyPayload),
    },
  );
  return normalizePerson(raw);
}

export async function deleteGoogleContact(
  accessToken: string,
  resourceName: string,
): Promise<void> {
  await peopleFetch<Record<string, never>>(
    `/${resourceName}:deleteContact`,
    accessToken,
    {
      method: 'DELETE',
    },
  );
}
