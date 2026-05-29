'use client';

import { createContext, useContext, useEffect, useState } from 'react';

const FavoritesContext = createContext();

export const FavoritesProvider = ({ children }) => {
  const [favorites, setFavorites] = useState([]);

  useEffect(() => {
    try {
      const savedFavorites = localStorage.getItem('favorites');
      if (savedFavorites) {
        const parsedFavorites = JSON.parse(savedFavorites);
        if (Array.isArray(parsedFavorites)) {
          setFavorites(parsedFavorites);
        }
      }
    } catch (error) {
      console.error('Error al cargar favoritos:', error);
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites));
  }, [favorites]);

  const isFavorite = (productId) => favorites.some((favorite) => favorite.id === productId);

  const toggleFavorite = (product) => {
    if (!product) return false;

    const currentFavorite = isFavorite(product.id);

    setFavorites((currentFavorites) => {
      const favoriteIndex = currentFavorites.findIndex((favorite) => favorite.id === product.id);

      if (favoriteIndex !== -1) {
        return currentFavorites.filter((favorite) => favorite.id !== product.id);
      }

      return [
        ...currentFavorites,
        {
          id: product.id,
          name: product.name,
          slug: product.slug,
          price: product.price,
          images: Array.isArray(product.images) ? product.images : [],
          category: product.category || null,
        },
      ];
    });

    return !currentFavorite;
  };

  const removeFavorite = (productId) => {
    setFavorites((currentFavorites) => currentFavorites.filter((favorite) => favorite.id !== productId));
  };

  return (
    <FavoritesContext.Provider
      value={{
        favorites,
        isFavorite,
        toggleFavorite,
        removeFavorite,
      }}
    >
      {children}
    </FavoritesContext.Provider>
  );
};

export const useFavorites = () => {
  const context = useContext(FavoritesContext);
  if (!context) {
    throw new Error('useFavorites debe usarse dentro de un FavoritesProvider');
  }
  return context;
};
