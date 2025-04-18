"use client"
import React, { useEffect } from 'react';

const Iframe: React.FC = () => {
  const sendMessageToParent = (message: string) => {
    window.parent.postMessage(message, 'http://localhost:3000');
  };

  const getCookieValue = (name: string) => {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    if (match) {
      return match[2];
    }
    return null;
  };

  useEffect(() => {
    const openButton = document.getElementById('openButton');
    const closeButton = document.getElementById('closeButton');

    if (openButton && closeButton) {
      openButton.addEventListener('click', () => sendMessageToParent('openModal'));
      closeButton.addEventListener('click', () => sendMessageToParent('closeModal'));
    }

    // Retrieve the cookie and print it
    const modalStateCookie = getCookieValue('modalState');
    console.log('Modal State Cookie:', modalStateCookie);

    return () => {
      if (openButton && closeButton) {
        openButton.removeEventListener('click', () => sendMessageToParent('openModal'));
        closeButton.removeEventListener('click', () => sendMessageToParent('closeModal'));
      }
    };
  }, []);

  return (
    <div>
      <button id="openButton">Open Modal</button>
      <button id="closeButton">Close Modal</button>
    </div>
  );
};

export default Iframe;
