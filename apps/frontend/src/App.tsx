import { useState, useEffect} from 'react';

interface Workspace {
  id: string;
  name: string;
  description: string;
}

function App() {

  const [workspaces, setWorkspaces] = useState<Workspace[]>([]);

  const fetchWorkspacesData = async () => {
    try {
      const response = await fetch('/api/v1/workspaces');

      if (!response.ok) {
        throw new Error('Failed to fetch workspaces');
      }

      const data = await response.json();
      setWorkspaces(data.workspaces);
    } catch (error) {
      console.log(error);
    }
  };

  useEffect(() => {
    fetchWorkspacesData();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold underline"> My workspaces </h1>
      {workspaces.map(ws => (
        <div key={ws.id}>
          <h3>{ws.name}</h3>
          <p>{ws.description}</p>
        </div>
      ))}
    </div>
  )
}

export default App