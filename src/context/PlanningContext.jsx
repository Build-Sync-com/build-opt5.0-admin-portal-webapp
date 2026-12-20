import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { apiFetch } from '../lib/api'
import { collectSubtree } from '../data/planning'
import { useSites } from './SitesContext'

// Planning data per site: holidays (saved on the site) and program tasks (loaded from the API).
const PlanningContext = createContext(null)

const NO_HOLIDAYS = []
const NO_TASKS = []

export function PlanningProvider({ children }) {
  const { getSite, saveHolidays } = useSites()
  // { [siteId]: task[] }, only for sites already loaded.
  const [tasksBySite, setTasksBySite] = useState({})
  const [errors, setErrors] = useState({})
  const requested = useRef(new Set())

  // Loads a site's tasks once.
  const loadTasks = useCallback(async (siteId) => {
    if (requested.current.has(siteId)) return
    requested.current.add(siteId)
    try {
      const tasks = await apiFetch(`/sites/${siteId}/tasks`)
      setTasksBySite((prev) => ({ ...prev, [siteId]: tasks }))
      setErrors((prev) => ({ ...prev, [siteId]: null }))
    } catch (err) {
      requested.current.delete(siteId)
      setErrors((prev) => ({ ...prev, [siteId]: err }))
    }
  }, [])

  const getPlan = useCallback(
    (siteId) => ({
      holidays: getSite(siteId)?.holidays ?? NO_HOLIDAYS,
      tasks: tasksBySite[siteId] ?? NO_TASKS,
      loaded: siteId in tasksBySite,
      error: errors[siteId] ?? null,
    }),
    [getSite, tasksBySite, errors],
  )

  const setTasks = (siteId, change) =>
    setTasksBySite((prev) => ({ ...prev, [siteId]: change(prev[siteId] ?? []) }))

  const addTask = useCallback(async (siteId, { parentId = null, name }) => {
    const created = await apiFetch(`/sites/${siteId}/tasks`, { method: 'POST', body: { parentId, name } })
    setTasks(siteId, (tasks) => [...tasks, created])
    return created
  }, [])

  // Shows the change at once, then saves it. Puts the old task back if saving fails.
  const updateTask = useCallback(
    async (siteId, taskId, updates) => {
      const before = tasksBySite[siteId]?.find((t) => t.id === taskId)
      setTasks(siteId, (tasks) => tasks.map((t) => (t.id === taskId ? { ...t, ...updates } : t)))
      try {
        const saved = await apiFetch(`/tasks/${taskId}`, { method: 'PUT', body: updates })
        setTasks(siteId, (tasks) => tasks.map((t) => (t.id === taskId ? saved : t)))
      } catch (err) {
        if (before) setTasks(siteId, (tasks) => tasks.map((t) => (t.id === taskId ? before : t)))
        throw err
      }
    },
    [tasksBySite],
  )

  const setTaskCost = useCallback(
    (siteId, taskId, cost) => updateTask(siteId, taskId, { cost }),
    [updateTask],
  )

  // The backend deletes the task and everything under it.
  const deleteTask = useCallback(async (siteId, taskId) => {
    await apiFetch(`/tasks/${taskId}`, { method: 'DELETE' })
    setTasks(siteId, (tasks) => {
      const removeIds = new Set(collectSubtree(tasks, taskId).map((t) => t.id))
      return tasks.filter((t) => !removeIds.has(t.id))
    })
  }, [])

  const value = useMemo(
    () => ({ getPlan, loadTasks, saveHolidays, addTask, updateTask, setTaskCost, deleteTask }),
    [getPlan, loadTasks, saveHolidays, addTask, updateTask, setTaskCost, deleteTask],
  )

  return <PlanningContext.Provider value={value}>{children}</PlanningContext.Provider>
}

export function usePlanning() {
  const ctx = useContext(PlanningContext)
  if (!ctx) throw new Error('usePlanning must be used within a PlanningProvider')
  return ctx
}

// A site's plan, loading its tasks the first time.
export function useSitePlan(siteId) {
  const { getPlan, loadTasks } = usePlanning()
  useEffect(() => {
    if (siteId) loadTasks(siteId)
  }, [siteId, loadTasks])
  return getPlan(siteId)
}
