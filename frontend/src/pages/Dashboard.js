import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import axios from "axios";
import { 
  BookOpen, MessageCircle, Pill, Syringe, 
  Brain, ClipboardCheck, PenLine, BarChart3,
  Globe, Moon, Sun, ChevronRight 
} from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const iconMap = {
  "pill": Pill,
  "book-open": BookOpen,
  "message-circle": MessageCircle,
  "syringe": Syringe
};

const learningModules = [
  { icon: Brain, title: "Karteikarten", subtitle: "Vokabeln lernen", path: "/flashcards", color: "text-blue-500" },
  { icon: ClipboardCheck, title: "Multiple Choice", subtitle: "Wissen testen", path: "/quiz", color: "text-green-500" },
  { icon: PenLine, title: "Lückentext", subtitle: "Ausfüllen üben", path: "/fill-blanks", color: "text-purple-500" },
  { icon: MessageCircle, title: "Freies Schreiben", subtitle: "Antworten formulieren", path: "/free-writing", color: "text-orange-500" }
];

export default function Dashboard({ language }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      toast.error("Fehler beim Laden der Kategorien");
    } finally {
      setLoading(false);
    }
  };

  const getLocalizedName = (category) => {
    const map = { croatian: "name_hr", serbian: "name_sr", bosnian: "name_bs" };
    return category[map[language]] || category.name_de;
  };

  const changeLanguage = () => {
    localStorage.removeItem("medlingua_language");
    window.location.reload();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary text-2xl">Laden...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      {/* Header */}
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
              <Globe className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-xl font-bold" data-testid="dashboard-header">MedLingua Balkan</h1>
              <p className="text-xs text-muted-foreground">Fachsprachenprüfung</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              data-testid="theme-toggle"
            >
              {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
            </Button>
            <Button variant="outline" onClick={changeLanguage} data-testid="change-language-btn">
              Sprache ändern
            </Button>
            <Button onClick={() => navigate("/progress")} data-testid="progress-btn">
              <BarChart3 className="w-4 h-4 mr-2" />
              Fortschritt
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 space-y-16">
        {/* Categories */}
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Kategorien</h2>
            <p className="text-muted-foreground text-lg">Wählen Sie einen Bereich zum Lernen</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((category) => {
              const Icon = iconMap[category.icon] || BookOpen;
              return (
                <Card
                  key={category.id}
                  className="group relative overflow-hidden p-6 cursor-pointer border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                  onClick={() => navigate(`/vocabulary/${category.name_de}`)}
                  data-testid={`category-${category.name_de}`}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  <div className="relative space-y-4">
                    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                      <Icon className="w-6 h-6 text-primary" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold mb-1">{getLocalizedName(category)}</h3>
                      <p className="text-sm text-muted-foreground">{category.description}</p>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* Learning Modules */}
        <section className="space-y-6">
          <div className="space-y-2">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Lernmethoden</h2>
            <p className="text-muted-foreground text-lg">Verschiedene Wege zum Erfolg</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {learningModules.map((module, idx) => (
              <Card
                key={idx}
                className="group relative overflow-hidden p-6 cursor-pointer border-2 hover:border-primary/50 transition-all duration-300 hover:shadow-lg hover:-translate-y-1"
                onClick={() => {
                  if (categories.length > 0) {
                    navigate(`${module.path}/${categories[0].name_de}`);
                  }
                }}
                data-testid={`learning-module-${idx}`}
              >
                <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <div className="relative space-y-4">
                  <div className={`w-12 h-12 rounded-xl bg-muted flex items-center justify-center`}>
                    <module.icon className={`w-6 h-6 ${module.color}`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold mb-1">{module.title}</h3>
                    <p className="text-sm text-muted-foreground">{module.subtitle}</p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                </div>
              </Card>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}