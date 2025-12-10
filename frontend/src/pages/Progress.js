import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress as ProgressBar } from "@/components/ui/progress";
import axios from "axios";
import { ArrowLeft, Trophy, Target, Calendar, TrendingUp } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function Progress({ language }) {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [progressData, setProgressData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const categoriesRes = await axios.get(`${API}/categories`);
      const cats = categoriesRes.data;
      setCategories(cats);

      const progressPromises = cats.map(cat =>
        axios.get(`${API}/progress?language=${language}&category=${cat.name_de}`)
          .then(res => ({ ...res.data, category: cat }))
          .catch(() => ({ category: cat, completed_terms: 0, total_terms: 0, quiz_score: 0 }))
      );

      const progress = await Promise.all(progressPromises);
      setProgressData(progress);
    } catch (error) {
      toast.error("Fehler beim Laden");
    } finally {
      setLoading(false);
    }
  };

  const totalCompleted = progressData.reduce((sum, p) => sum + p.completed_terms, 0);
  const totalTerms = progressData.reduce((sum, p) => sum + p.total_terms, 0);
  const overallProgress = totalTerms > 0 ? Math.round((totalCompleted / totalTerms) * 100) : 0;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-primary text-2xl">Laden...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-muted/20 to-background">
      <header className="glass-card sticky top-0 z-50 border-b">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <Button variant="ghost" onClick={() => navigate("/")} data-testid="back-btn">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Zurück
            </Button>
            <h1 className="text-2xl font-bold">Mein Fortschritt</h1>
            <div className="w-24" />
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-6xl space-y-12">
        {/* Overall Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Target className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gesamtfortschritt</p>
                <p className="text-3xl font-bold">{overallProgress}%</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-secondary/10 flex items-center justify-center">
                <Trophy className="w-6 h-6 text-secondary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Gelernte Begriffe</p>
                <p className="text-3xl font-bold">{totalCompleted}</p>
              </div>
            </div>
          </Card>

          <Card className="p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-accent flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Kategorien</p>
                <p className="text-3xl font-bold">{categories.length}</p>
              </div>
            </div>
          </Card>
        </section>

        {/* Category Progress */}
        <section className="space-y-6">
          <h2 className="text-2xl font-bold">Fortschritt nach Kategorie</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {progressData.map((progress, idx) => {
              const percentage = progress.total_terms > 0
                ? Math.round((progress.completed_terms / progress.total_terms) * 100)
                : 0;

              return (
                <Card key={idx} className="p-6 space-y-4" data-testid={`progress-card-${idx}`}>
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-xl font-bold">{progress.category.name_de}</h3>
                      <p className="text-sm text-muted-foreground">
                        {progress.completed_terms} von {progress.total_terms} Begriffen
                      </p>
                    </div>
                    <div className="text-2xl font-bold text-primary">{percentage}%</div>
                  </div>

                  <ProgressBar value={percentage} className="h-3" />

                  {progress.quiz_score > 0 && (
                    <div className="pt-3 border-t">
                      <p className="text-sm text-muted-foreground">
                        <strong>Quiz-Punkte:</strong> {progress.quiz_score}
                      </p>
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        </section>

        {/* Motivation */}
        <Card className="p-8 text-center bg-gradient-to-br from-primary/10 to-secondary/10 border-primary/20">
          <h3 className="text-2xl font-bold mb-3">
            {overallProgress < 25
              ? "🚀 Großartig! Sie haben angefangen!"
              : overallProgress < 50
              ? "💪 Weiter so! Sie machen Fortschritte!"
              : overallProgress < 75
              ? "🌟 Ausgezeichnet! Bleiben Sie dran!"
              : "🏆 Fantastisch! Sie sind fast am Ziel!"}
          </h3>
          <p className="text-muted-foreground">
            Regelmäßiges Üben ist der Schlüssel zum Erfolg in der Fachsprachenprüfung.
          </p>
        </Card>
      </main>
    </div>
  );
}