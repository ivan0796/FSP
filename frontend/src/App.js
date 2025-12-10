import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { Toaster } from "@/components/ui/sonner";
import { useState, useEffect } from "react";
import LanguageSelection from "@/pages/LanguageSelection";
import Dashboard from "@/pages/Dashboard";
import VocabularyBrowser from "@/pages/VocabularyBrowser";
import Flashcards from "@/pages/Flashcards";
import MultipleChoice from "@/pages/MultipleChoice";
import FillInBlanks from "@/pages/FillInBlanks";
import FreeWriting from "@/pages/FreeWriting";
import Progress from "@/pages/Progress";

function App() {
  const [selectedLanguage, setSelectedLanguage] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem("medlingua_language");
    if (saved) {
      setSelectedLanguage(saved);
    }
  }, []);

  const handleLanguageSelect = (lang) => {
    setSelectedLanguage(lang);
    localStorage.setItem("medlingua_language", lang);
  };

  if (!selectedLanguage) {
    return (
      <ThemeProvider attribute="class" defaultTheme="light">
        <LanguageSelection onSelect={handleLanguageSelect} />
        <Toaster />
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider attribute="class" defaultTheme="light">
      <div className="App">
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Dashboard language={selectedLanguage} />} />
            <Route path="/vocabulary/:category" element={<VocabularyBrowser language={selectedLanguage} />} />
            <Route path="/flashcards/:category" element={<Flashcards language={selectedLanguage} />} />
            <Route path="/quiz/:category" element={<MultipleChoice language={selectedLanguage} />} />
            <Route path="/fill-blanks/:category" element={<FillInBlanks language={selectedLanguage} />} />
            <Route path="/free-writing/:category" element={<FreeWriting language={selectedLanguage} />} />
            <Route path="/progress" element={<Progress language={selectedLanguage} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </div>
    </ThemeProvider>
  );
}

export default App;