import { Footprints, Flag, Trophy, TrendingUp, Flame, Dumbbell, Crown, Medal, Weight, Moon, Camera, Users, Award } from 'lucide-react'
const ICONOS = { footprints: Footprints, flag: Flag, trophy: Trophy, 'trending-up': TrendingUp, flame: Flame, dumbbell: Dumbbell, crown: Crown, medal: Medal, weight: Weight, moon: Moon, camera: Camera, users: Users }
export const iconoLogro = (n) => ICONOS[n] ?? Award
