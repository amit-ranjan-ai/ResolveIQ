import { api } from "./api";

export type MembershipRole = "OWNER" | "ADMIN" | "AGENT" | "REQUESTER";

export interface OrganisationMembership {
  id: string;
  organisation_id: string;
  user_id: string;
  role: MembershipRole;
  is_active: boolean;
}

export interface OrganisationMember {
  id: string;
  organisation_id: string;
  user_id: string;
  full_name: string;
  email: string;
  user_is_active: boolean;
  role: MembershipRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrganisationMemberCreate {
  full_name: string;
  email: string;
  password: string;
  role: MembershipRole;
}

export interface OrganisationMemberUpdate {
  role?: MembershipRole;
  is_active?: boolean;
}

export async function getMyOrganisationMembership(
  organisationId: string,
  signal?: AbortSignal,
): Promise<OrganisationMembership> {
  const response = await api.get<OrganisationMembership>(
    `/organisations/${organisationId}/my-membership`,
    { signal },
  );

  return response.data;
}

export async function getOrganisationMembers(
  organisationId: string,
  signal?: AbortSignal,
): Promise<OrganisationMember[]> {
  const response = await api.get<OrganisationMember[]>(
    `/organisations/${organisationId}/members`,
    { signal },
  );

  return response.data;
}

export async function createOrganisationUser(
  organisationId: string,
  data: OrganisationMemberCreate,
): Promise<unknown> {
  const response = await api.post(
    `/organisations/${organisationId}/users`,
    data,
  );

  return response.data;
}

export async function addExistingOrganisationMember(
  organisationId: string,
  userId: string,
  role: MembershipRole,
): Promise<unknown> {
  const response = await api.post(`/organisations/${organisationId}/members`, {
    user_id: userId,
    role,
  });

  return response.data;
}

export async function updateOrganisationMember(
  organisationId: string,
  membershipId: string,
  data: OrganisationMemberUpdate,
): Promise<OrganisationMember> {
  const response = await api.patch<OrganisationMember>(
    `/organisations/${organisationId}/members/${membershipId}`,
    data,
  );

  return response.data;
}
