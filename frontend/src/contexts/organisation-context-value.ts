import { createContext } from "react";

import type { Organisation } from "@/services/dashboard";

export interface OrganisationContextType {
  organisations: Organisation[];
  selectedOrganisationId: string;
  setSelectedOrganisationId: (id: string) => void;
  isLoadingOrganisations: boolean;
  refreshOrganisations: () => Promise<void>;
}

export const OrganisationContext = createContext<
  OrganisationContextType | undefined
>(undefined);
