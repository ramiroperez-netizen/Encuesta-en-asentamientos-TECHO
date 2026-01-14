
import React from 'react';
import { TechoLogo } from './TechoLogos';

export const Header: React.FC = () => {
  return (
    <header className="bg-white text-techo-blue px-4 py-3 sticky top-0 z-50 shadow-sm border-b border-gray-100">
      <div className="container mx-auto flex items-center justify-between">
        <div className="flex items-center space-x-4">
          {/* Logo TECHO - Vector */}
          <div className="h-10 text-techo-blue flex items-center">
             <TechoLogo className="h-full text-4xl" />
          </div>
          
          {/* Divider and App Name */}
          <div className="hidden sm:flex border-l-2 border-gray-200 pl-4 h-8 items-center">
            <p className="text-[10px] md:text-xs font-sans font-bold tracking-[0.2em] uppercase text-gray-500">
              Sistema de Encuestas
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
