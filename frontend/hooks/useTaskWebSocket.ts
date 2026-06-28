import { useEffect } from 'react';
import { connectToHub } from '../services/api';

export function useTaskWebSocket(
  onTaskCreated?: (task: any) => void,
  onStatusChanged?: (data: any) => void,
  onTaskAssigned?: (data: any) => void,
) {
  useEffect(() => {
    const disconnect = connectToHub(
      (task) => {
        console.log('Task created:', task);
        onTaskCreated?.(task);
      },
      (data) => {
        console.log('Status changed:', data);
        onStatusChanged?.(data);
      },
      (data) => {
        console.log('Task assigned:', data);
        onTaskAssigned?.(data);
      },
    );
    return disconnect;
  }, []);
}
