import { createContext, useContext } from 'react'
import type { User } from './types'

type MeContext = { me: User | null; failed: boolean; retry: () => void }
export const MeContext = createContext<MeContext>({ me: null, failed: false, retry: () => {} })

/** The current user, or null until the server has answered. */
export const useMe = () => useContext(MeContext)
