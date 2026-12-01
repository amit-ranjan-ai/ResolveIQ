import { api } from "./api";

export type OrganisationStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export interface OrganisationSettings {
  id: string;
  name: string;
  slug: string;
  email: string | null;
  status: OrganisationStatus;
  created_at: string;
  updated_at: string;
}

export interface OrganisationSettingsUpdate {
  name: string;
  slug: string;
  email: string | null;
  status: OrganisationStatus;
}

export async function getOrganisationSettings(
  organisationId: string,
): Promise<OrganisationSettings> {
  const response = await api.get<OrganisationSettings>(
    `/organisations/${organisationId}`,
  );

  return response.data;
}

export async function updateOrganisationSettings(
  organisationId: string,
  data: OrganisationSettingsUpdate,
): Promise<OrganisationSettings> {
  const response = await api.patch<OrganisationSettings>(
    `/organisations/${organisationId}`,
    data,
  );

  return response.data;
}
