import { useContext } from 'react';
import { SocketContext, type SocketContextValue } from '@/contexts/SocketContext';

export function useSocket(): SocketContextValue {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
}