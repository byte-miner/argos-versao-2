
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';

interface PlaceholderPageProps {
  title: string;
}

const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ title }) => {
  return (
    <div>
        <h2 className="text-2xl font-light text-gray-800 mb-6">{title}</h2>
        <Card>
            <CardContent className="p-10 text-center text-gray-500">
                <p>Esta página está em construção.</p>
                <p>O conteúdo para "{title}" será adicionado em breve.</p>
            </CardContent>
        </Card>
    </div>
  );
};

export default PlaceholderPage;
