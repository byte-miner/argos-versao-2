
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import LayoutSkeleton from './layout/LayoutSkeleton';

// Fix: Changed children prop type from JSX.Element to React.ReactNode to resolve "Cannot find namespace 'JSX'" error.
const ProtectedRoute = ({ children }: { children: React.ReactNode }) => {
    const { token, isLoading } = useAuth();
    const location = useLocation();

    if (isLoading) {
        // Mostra um skeleton/loading enquanto verifica a autenticação
        return <LayoutSkeleton />;
    }

    if (!token) {
        // Se não estiver autenticado, redireciona para o login
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return children;
};

export default ProtectedRoute;