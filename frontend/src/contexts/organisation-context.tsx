import { useCallback, useEffect, useState, type ReactNode } from "react";

import { OrganisationContext } from "@/contexts/organisation-context-value";
import { useAuth } from "@/contexts/use-auth";
import { getOrganisations, type Organisation } from "@/services/dashboard";

export function OrganisationProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  const [organisations, setOrganisations] = useState<Organisation[]>([]);
  const [selectedOrganisationId, setSelectedOrganisationId] = useState("");
  const [isLoadingOrganisations, setIsLoadingOrganisations] = useState(true);

  const refreshOrganisations = useCallback(async () => {
    if (isAuthLoading) return;

    if (!userId) {
      setOrganisations([]);
      setSelectedOrganisationId("");
      setIsLoadingOrganisations(false);
      return;
    }

    setIsLoadingOrganisations(true);

    try {
      const data = await getOrganisations();

      setOrganisations(data);

      setSelectedOrganisationId((currentId) => {
        const currentOrganisation = data.find(
          (organisation) => organisation.id === currentId,
        );

        return currentOrganisation ? currentId : (data[0]?.id ?? "");
      });
    } catch (error) {
      console.error("Failed to load organisations:", error);
      setOrganisations([]);
      setSelectedOrganisationId("");
    } finally {
      setIsLoadingOrganisations(false);
    }
  }, [isAuthLoading, userId]);

  useEffect(() => {
    let active = true;

    async function loadOrganisations() {
      if (isAuthLoading) return;

      if (!userId) {
        setOrganisations([]);
        setSelectedOrganisationId("");
        setIsLoadingOrganisations(false);
        return;
      }

      setIsLoadingOrganisations(true);

      try {
        const data = await getOrganisations();

        if (!active) return;

        setOrganisations(data);

        setSelectedOrganisationId((currentId) => {
          const currentOrganisation = data.find(
            (organisation) => organisation.id === currentId,
          );

          return currentOrganisation ? currentId : (data[0]?.id ?? "");
        });
      } catch (error) {
        if (active) {
          console.error("Failed to load organisations:", error);
          setOrganisations([]);
          setSelectedOrganisationId("");
        }
      } finally {
        if (active) {
          setIsLoadingOrganisations(false);
        }
      }
    }

    void loadOrganisations();

    return () => {
      active = false;
    };
  }, [userId, isAuthLoading]);

  return (
    <OrganisationContext.Provider
      value={{
        organisations,
        selectedOrganisationId,
        setSelectedOrganisationId,
        isLoadingOrganisations,
        refreshOrganisations,
      }}
    >
      {children}
    </OrganisationContext.Provider>
  );
}
