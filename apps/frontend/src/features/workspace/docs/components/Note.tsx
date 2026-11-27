import type { NoteProps } from '../types/docs.types'
import Icon from '../../components/Icon'

export const Note = ({ icon, className, children }: NoteProps) => (
  <div className={`flex gap-3 rounded-xl border p-4 ${className}`}>
    <Icon name={icon} className="mt-0.5 size-5" />
    <div>{children}</div>
  </div>
)