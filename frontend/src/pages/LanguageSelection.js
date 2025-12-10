import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Globe } from "lucide-react";

const languages = [
  { code: "croatian", name: "Hrvatski", flag: "🇭🇷", description: "Kroatisch" },
  { code: "serbian", name: "Српски", flag: "🇷🇸", description: "Serbisch" },
  { code: "bosnian", name: "Bosanski", flag: "🇧🇦", description: "Bosnisch" }
];

export default function LanguageSelection({ onSelect }) {
  const [hoveredLang, setHoveredLang] = useState(null);

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/30 to-background flex items-center justify-center p-6">
      <div className="max-w-4xl w-full space-y-8">
        <div className="text-center space-y-4">
          <div className="flex justify-center mb-6">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/20 blur-3xl rounded-full" />
              <Globe className="w-20 h-20 text-primary relative" strokeWidth={1.5} />
            </div>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight" data-testid="app-title">
            MedLingua Balkan
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto">
            Vorbereitung auf die deutsche Fachsprachenprüfung
          </p>
        </div>

        <div className="space-y-4">
          <h2 className="text-xl md:text-2xl font-semibold text-center">Wählen Sie Ihre Sprache</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {languages.map((lang) => (
              <Card
                key={lang.code}
                className={`group relative overflow-hidden p-8 cursor-pointer border-2 transition-all duration-300 hover:border-primary/50 hover:shadow-lg hover:-translate-y-1 ${
                  hoveredLang === lang.code ? "border-primary" : ""
                }`}
                onMouseEnter={() => setHoveredLang(lang.code)}
                onMouseLeave={() => setHoveredLang(null)}
                onClick={() => onSelect(lang.code)}
                data-testid={`language-${lang.code}`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative space-y-4 text-center">
                  <div className="text-6xl">{lang.flag}</div>
                  <div className="space-y-1">
                    <h3 className="text-2xl font-bold">{lang.name}</h3>
                    <p className="text-sm text-muted-foreground">{lang.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>

        <div className="text-center text-sm text-muted-foreground space-y-2">
          <p>Unterstützt medizinische Fachbegriffe, Redemittel und interaktive Übungen</p>
          <p className="flex items-center justify-center gap-2">
            <span className="w-2 h-2 bg-secondary rounded-full animate-pulse" />
            KI-gestützte Übersetzungen und Aussprache
          </p>
        </div>
      </div>
    </div>
  );
}