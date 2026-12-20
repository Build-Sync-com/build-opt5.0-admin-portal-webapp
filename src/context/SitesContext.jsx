import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { apiFetch } from '../lib/api'

const SitesContext = createContext(null)

// Assigned users are not saved in the backend yet (step 3), so they live only in this page session.
const withUsers = (site, previous) => ({ ...site, assignedUsers: previous?.assignedUsers ?? [] })

export function SitesProvider({ children }) {
  const [sites, setSites] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    apiFetch('/sites')
      .then((data) => {
        if (!cancelled) setSites(data.map((site) => withUsers(site)))
      })
      .catch((err) => {
        if (!cancelled) setError(err)
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const value = useMemo(
    () => ({
      sites,
      isLoading,
      error,
      getSite: (id) => sites.find((site) => site.id === id),
      addSite: async (site) => {
        const saved = withUsers(await apiFetch('/sites', { method: 'POST', body: site }))
        setSites((prev) => [...prev, saved])
        return saved
      },
      updateSite: async (id, updates) => {
        const saved = await apiFetch(`/sites/${id}`, { method: 'PUT', body: updates })
        setSites((prev) => prev.map((site) => (site.id === id ? withUsers(saved, site) : site)))
      },
      // Holidays are saved on the site (used by Planning).
      saveHolidays: async (id, holidays) => {
        const saved = await apiFetch(`/sites/${id}/holidays`, { method: 'PUT', body: { holidays } })
        setSites((prev) => prev.map((site) => (site.id === id ? { ...site, holidays: saved.holidays } : site)))
      },
      deleteSite: async (id) => {
        await apiFetch(`/sites/${id}`, { method: 'DELETE' })
        setSites((prev) => prev.filter((site) => site.id !== id))
      },
      addAssignedUser: async (siteId, assignment) => {
        const newAssignment = {
          assignedDate: new Date().toISOString().slice(0, 10),
          ...assignment,
          id: crypto.randomUUID(),
        }
        setSites((prev) =>
          prev.map((site) =>
            site.id === siteId ? { ...site, assignedUsers: [...site.assignedUsers, newAssignment] } : site,
          ),
        )
        return newAssignment
      },
      removeAssignedUser: async (siteId, assignmentId) => {
        setSites((prev) =>
          prev.map((site) =>
            site.id === siteId
              ? { ...site, assignedUsers: site.assignedUsers.filter((a) => a.id !== assignmentId) }
              : site,
          ),
        )
      },
    }),
    [sites, isLoading, error],
  )

  return <SitesContext.Provider value={value}>{children}</SitesContext.Provider>
}

export function useSites() {
  const ctx = useContext(SitesContext)
  if (!ctx) throw new Error('useSites must be used within a SitesProvider')
  return ctx
}
