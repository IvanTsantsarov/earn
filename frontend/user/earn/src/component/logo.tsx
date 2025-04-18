// AvatarDemo.tsx
import React from 'react';
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface AvatarDemoProps {
  src: string | undefined;
  fallback: string;
  onClick?: (id?: number) => void; // Modify onClick prop to accept id
  clickable?: boolean;
  id?: number;
  className?: string; // Add className prop
}

const AvatarDemo: React.FC<AvatarDemoProps> = ({ src, fallback, onClick, clickable, id, className }) => {
  const handleClick = () => {
    if (onClick) {
      onClick(id);
    }
  };

  return (
    <Avatar 
      onClick={handleClick}
      className={className} // Apply className
      style={{ cursor: clickable ? 'pointer' : 'default' }}
      data-id={id} // Add custom data-id attribute
    >
      <AvatarImage src={src} alt={fallback} />
      <AvatarFallback>{fallback}</AvatarFallback>
    </Avatar>
  );
};

export default AvatarDemo;
