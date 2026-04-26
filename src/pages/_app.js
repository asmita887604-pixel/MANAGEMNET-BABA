import "@/styles/globals.css";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import { Toaster } from 'react-hot-toast';

export default function App({ Component, pageProps }) {
  return (
    <>
      <Toaster position="bottom-right" />
      
      {/* 1. Global Header (Visible everywhere) */}
      <Header />
      
      {/* 2. Main Content */}
      <main>
        <Component {...pageProps} />
      </main>

      {/* 3. Global Footer (Visible everywhere) */}
      <Footer />
    </>
  );
}