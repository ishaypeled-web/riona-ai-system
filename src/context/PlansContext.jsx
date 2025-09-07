import { createContext, useContext, useState, useEffect } from 'react';

const PlansContext = createContext();

export const usePlans = () => {
  const context = useContext(PlansContext);
  if (!context) {
    throw new Error('usePlans must be used within a PlansProvider');
  }
  return context;
};

export const PlansProvider = ({ children }) => {
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);

  // Fetch plans from API
  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const response = await fetch('/api/plans');
      const data = await response.json();
      setPlans(data);
    } catch (error) {
      console.error('Error fetching plans:', error);
    } finally {
      setLoading(false);
    }
  };

  const createPlan = async ({ name, description }) => {
    try {
      const response = await fetch('/api/plans', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ name, description }),
      });
      const newPlan = await response.json();
      setPlans(prev => [...prev, newPlan]);
      return newPlan;
    } catch (error) {
      console.error('Error creating plan:', error);
      throw error;
    }
  };

  const addFiles = async (planId, files) => {
    try {
      const formData = new FormData();
      files.forEach(file => {
        formData.append('files', file);
      });

      const response = await fetch(`/api/plans/${planId}/files`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload files');
      }

      const uploadedFiles = await response.json();
      
      // Update the plan with new files
      setPlans(prev => prev.map(plan => 
        plan.id === planId 
          ? { ...plan, files: [...plan.files, ...uploadedFiles] }
          : plan
      ));

      return uploadedFiles;
    } catch (error) {
      console.error('Error uploading files:', error);
      throw error;
    }
  };

  const deleteFile = async (planId, fileId) => {
    try {
      const response = await fetch(`/api/plans/${planId}/files/${fileId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        throw new Error('Failed to delete file');
      }

      // Update the plan by removing the file
      setPlans(prev => prev.map(plan => 
        plan.id === planId 
          ? { ...plan, files: plan.files.filter(f => f.id !== fileId) }
          : plan
      ));
    } catch (error) {
      console.error('Error deleting file:', error);
      throw error;
    }
  };

  const moveFile = async (fromPlanId, toPlanId, fileId) => {
    try {
      const response = await fetch(`/api/plans/${fromPlanId}/files/${fileId}/move/${toPlanId}`, {
        method: 'POST',
      });

      if (!response.ok) {
        throw new Error('Failed to move file');
      }

      // Update both plans
      setPlans(prev => prev.map(plan => {
        if (plan.id === fromPlanId) {
          const fileToMove = plan.files.find(f => f.id === fileId);
          return { ...plan, files: plan.files.filter(f => f.id !== fileId) };
        } else if (plan.id === toPlanId) {
          const fromPlan = prev.find(p => p.id === fromPlanId);
          const fileToMove = fromPlan.files.find(f => f.id === fileId);
          return { ...plan, files: [...plan.files, fileToMove] };
        }
        return plan;
      }));
    } catch (error) {
      console.error('Error moving file:', error);
      throw error;
    }
  };

  const setFileStatus = async (planId, fileId, status) => {
    try {
      const response = await fetch(`/api/plans/${planId}/files/${fileId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status }),
      });

      if (!response.ok) {
        throw new Error('Failed to update file status');
      }

      const updatedFile = await response.json();

      // Update the file in the plan
      setPlans(prev => prev.map(plan => 
        plan.id === planId 
          ? { 
              ...plan, 
              files: plan.files.map(f => f.id === fileId ? updatedFile : f) 
            }
          : plan
      ));
    } catch (error) {
      console.error('Error updating file status:', error);
      throw error;
    }
  };

  const updateFile = async (planId, fileId, updates) => {
    try {
      const response = await fetch(`/api/plans/${planId}/files/${fileId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Failed to update file');
      }

      const updatedFile = await response.json();

      // Update the file in the plan
      setPlans(prev => prev.map(plan => 
        plan.id === planId 
          ? { 
              ...plan, 
              files: plan.files.map(f => f.id === fileId ? updatedFile : f) 
            }
          : plan
      ));
    } catch (error) {
      console.error('Error updating file:', error);
      throw error;
    }
  };

  const reorderFile = (planId, fileId, direction) => {
    setPlans(prev => prev.map(plan => {
      if (plan.id !== planId) return plan;
      
      const files = [...plan.files];
      const currentIndex = files.findIndex(f => f.id === fileId);
      
      if (currentIndex === -1) return plan;
      
      const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      
      if (newIndex < 0 || newIndex >= files.length) return plan;
      
      // Swap files
      [files[currentIndex], files[newIndex]] = [files[newIndex], files[currentIndex]];
      
      return { ...plan, files };
    }));
  };

  const value = {
    plans,
    loading,
    createPlan,
    addFiles,
    deleteFile,
    moveFile,
    setFileStatus,
    updateFile,
    reorderFile,
  };

  return (
    <PlansContext.Provider value={value}>
      {children}
    </PlansContext.Provider>
  );
};

