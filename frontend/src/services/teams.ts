import { api } from "./api";

export interface Team {
  id: string;
  organisation_id: string;
  name: string;
  description: string | null;
  team_lead_membership_id: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamMembership {
  id: string;
  organisation_id: string;
  team_id: string;
  organisation_membership_id: string;
  created_at: string;
}

export interface TeamCreate {
  name: string;
  description?: string | null;
}

export interface TeamUpdate {
  name?: string;
  description?: string | null;
  is_active?: boolean;
}

export async function getOrganisationTeams(
  organisationId: string,
): Promise<Team[]> {
  const response = await api.get<Team[]>(
    `/organisations/${organisationId}/teams`,
  );

  return response.data;
}

export async function createOrganisationTeam(
  organisationId: string,
  data: TeamCreate,
): Promise<Team> {
  const response = await api.post<Team>(
    `/organisations/${organisationId}/teams`,
    data,
  );

  return response.data;
}

export async function updateOrganisationTeam(
  teamId: string,
  data: TeamUpdate,
): Promise<Team> {
  const response = await api.patch<Team>(`/teams/${teamId}`, data);

  return response.data;
}

export async function getTeamMembers(
  teamId: string,
): Promise<TeamMembership[]> {
  const response = await api.get<TeamMembership[]>(`/teams/${teamId}/members`);

  return response.data;
}

export async function addTeamMember(
  teamId: string,
  organisationMembershipId: string,
): Promise<TeamMembership> {
  const response = await api.post<TeamMembership>(`/teams/${teamId}/members`, {
    organisation_membership_id: organisationMembershipId,
  });

  return response.data;
}

export async function removeTeamMember(
  teamId: string,
  organisationMembershipId: string,
): Promise<void> {
  await api.delete(`/teams/${teamId}/members/${organisationMembershipId}`);
}

export async function updateTeamLead(
  teamId: string,
  organisationMembershipId: string | null,
): Promise<Team> {
  const response = await api.patch<Team>(`/teams/${teamId}/lead`, {
    organisation_membership_id: organisationMembershipId,
  });

  return response.data;
}
