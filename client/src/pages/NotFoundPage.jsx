import React from 'react';
import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function NotFoundPage() {
  return (
    <div className="container py-24 text-center space-y-4 max-w-md">
      <p className="text-6xl font-extrabold text-primary/25">404</p>
      <h1 className="text-2xl font-bold">Page Not Found</h1>
      <p className="text-sm text-muted-foreground">
        The page you are looking for does not exist or may have been moved.
      </p>
      <Button asChild>
        <Link to="/">
          <Home className="h-4 w-4" />
          Back to Home
        </Link>
      </Button>
    </div>
  );
}
