import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LayoutSkeleton from './layout/LayoutSkeleton';

const AdminRoute = ({ children }: { children: React.ReactNode }) => {
    const { user, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        return <LayoutSkeleton />;
    }

    if (!user || user.role !== 'administrador') {
        return <Navigate to="/app" state={{ from: location }} replace />;
    }

    return <>{children}</>;
};

export default AdminRoute;
