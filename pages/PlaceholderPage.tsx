import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import ContentWrapper from '../components/layout/ContentWrapper';

interface PlaceholderPageProps {
  title: string;
}

const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ title }) => {
  return (
    <ContentWrapper>
        <div className="p-6">
            <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200 mb-6">{title}</h2>
            <Card>
                <CardContent className="p-10 text-center text-gray-500 dark:text-gray-400">
                    <p>Esta página está em construção.</p>
                    <p>O conteúdo para "{title}" será adicionado em breve.</p>
                </CardContent>
            </Card>
        </div>
    </ContentWrapper>
  );
};

export default PlaceholderPage;