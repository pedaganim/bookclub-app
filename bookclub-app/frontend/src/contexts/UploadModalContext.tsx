import React, { createContext, useContext, useState } from 'react';
import { LibraryConfig } from '../config/libraryConfig';

export const GENERIC_UPLOAD_CONFIG: LibraryConfig = {
  libraryType: 'all',
  slug: 'all',
  label: 'Library',
  shortLabel: 'All',
  emoji: '📦',
  tagline: '',
  description: '',
  postLabel: 'Add to Library',
  itemLabel: 'Item',
  itemLabelPlural: 'Items',
  emptyBrowseText: '',
  emptyMineText: '',
  searchPlaceholder: '',
  pageTitle: '',
  metaDescription: '',
  accentBg: 'bg-indigo-100',
  accentText: 'text-indigo-700',
  conditions: [],
  categories: [],
};

interface UploadModalContextValue {
  isOpen: boolean;
  openModal: () => void;
  closeModal: () => void;
  createdVersion: number;
  notifyCreated: () => void;
}

const UploadModalContext = createContext<UploadModalContextValue>({
  isOpen: false,
  openModal: () => {},
  closeModal: () => {},
  createdVersion: 0,
  notifyCreated: () => {},
});

export const UploadModalProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [createdVersion, setCreatedVersion] = useState(0);
  const notifyCreated = () => setCreatedVersion(v => v + 1);
  return (
    <UploadModalContext.Provider
      value={{
        isOpen,
        openModal: () => setIsOpen(true),
        closeModal: () => setIsOpen(false),
        createdVersion,
        notifyCreated,
      }}
    >
      {children}
    </UploadModalContext.Provider>
  );
};

export const useUploadModal = () => useContext(UploadModalContext);
