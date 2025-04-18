"use client";
import React, { useEffect } from 'react';

const Main: React.FC = () => {
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      console.log("event");

      const { data } = event;
      const overlay = document.getElementById('overlay');
      
      if (overlay) {
        if (data === 'openModal') {
          overlay.style.display = 'block';
          // Set a cookie when the modal is opened
          document.cookie = "modalState=open; path=/; domain=localhost";
        } else if (data === 'closeModal') {
          overlay.style.display = 'none';
          // Set a cookie when the modal is closed
          document.cookie = "modalState=closed; path=/; domain=localhost";
        }
      }
    };

    window.addEventListener('message', handleMessage);

    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  return (
    <div className='w-screen min-h-screen flex flex-col'>
      {/* Navigation Header */}
      <header className="w-full bg-gray-800 text-white p-4 text-center">
        <nav>
          <h1 className="text-xl font-bold">My Website</h1>
        </nav>
      </header>

      {/* Main Content */}
      <main className='flex-grow flex-wrap flex flex-col w-full h-auto bg-black'>
        <div id="overlay" className="overlay absolute z-20" style={{ display: 'none' }}>
          aaaaaaaaaaaaaaaaaaaaaaaaaa
        </div>
        <iframe 
          src="http://localhost:3000/?data=eyJ1c2VyIjp7ImlkIjo0NSwiZW1haWwiOiJ0ZXN0QHRlc3QuY29tIiwicHJlZmVyZW5jZUN1cnJlbmN5Ijp7ImlkIjoxLCJuYW1lIjoiRXVybyIsInN5bWJvbCI6IkVVUiJ9LCJ3YWxsZXRzIjpbeyJiYWxhbmNlIjoiMC4wMDAwMDAwMCIsImF2YWlsYWJsQmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJjdXJyZW5jeSI6eyJpZCI6MywibmFtZSI6IkJpdGNvaW4iLCJzeW1ib2wiOiJCVEMifX0seyJiYWxhbmNlIjoiMC4wMDAwMDAwMCIsImF2YWlsYWJsQmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJjdXJyZW5jeSI6eyJpZCI6NCwibmFtZSI6IkV0aGVyZXVtIiwic3ltYm9sIjoiRVRIIn19LHsiYmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJhdmFpbGFibEJhbGFuY2UiOiIwLjAwMDAwMDAwIiwiY3VycmVuY3kiOnsiaWQiOjUsIm5hbWUiOiJMaXRlY29pbiIsInN5bWJvbCI6IkxUQyJ9fSx7ImJhbGFuY2UiOiIwLjAwMDAwMDAwIiwiYXZhaWxhYmxCYWxhbmNlIjoiMC4wMDAwMDAwMCIsImN1cnJlbmN5Ijp7ImlkIjoyNywibmFtZSI6IkFyYml0cnVtIiwic3ltYm9sIjoiQVJCIn19LHsiYmFsYW5jZSI6IjAuMDAwMDAwMDAiLCJhdmFpbGFibEJhbGFuY2UiOiIwLjAwMDAwMDAwIiwiY3VycmVuY3kiOnsiaWQiOjI2LCJuYW1lIjoiQ2hhbmdlIiwic3ltYm9sIjoiQ0hBTkdFIn19XX0sInRpbWUiOjE3MzIwMzA4MDJ9&signature=c6fe2be84b28c528b4e80a973c8909375004b6c3e5c6199f9e0b5c3cd8356505&locale=bg" 
          frameBorder="0" 
          className='w-full min-h-screen' >
        </iframe>
      </main>

      {/* Footer */}
      <footer className="w-full bg-gray-800 text-white p-4 text-center">
        <p>© 2025 Test Website. All Rights Blabla.</p>
      </footer>
    </div>
  );
};

export default Main;
