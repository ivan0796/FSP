import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import axios from "axios";
import { ArrowLeft, Loader2, Send, CheckCircle, AlertCircle, Info } from "lucide-react";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function FreeWriting({ language }) {
  const { category } = useParams();
  const navigate = useNavigate();
  const [currentMedication, setCurrentMedication] = useState(null);
  const [medications, setMedications] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswer, setUserAnswer] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadMedications();
  }, [category]);

  const loadMedications = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API}/vocabulary?category=${category}&limit=20`);
      const meds = response.data;
      
      if (meds.length === 0) {
        toast.error("Keine Medikamente gefunden");
        navigate("/");
        return;
      }
      
      setMedications(meds);
      setCurrentMedication(meds[0]);
    } catch (error) {
      toast.error("Fehler beim Laden");
      navigate("/");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!userAnswer.trim() || submitting || !currentMedication) return;
    
    setSubmitting(true);
    try {
      // Analyze content with AI (ignoring spelling/grammar)
      const response = await axios.post(`${API}/analyze-counseling`, {
        medication: currentMedication.german,
        medication_details: {
          wirkstoff: currentMedication.wirkstoff,
          indikation: currentMedication.indikation,
          dosierung: currentMedication.dosierung,
          nebenwirkungen: currentMedication.nebenwirkungen,
          lagerung: currentMedication.lagerung
        },
        user_answer: userAnswer,
        language: language
      });
      
      setFeedback(response.data);
      toast.success("Analyse abgeschlossen!");
    } catch (error) {
      toast.error("Analyse fehlgeschlagen");
      console.error(error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 < medications.length) {
      setCurrentIndex(currentIndex + 1);
      setCurrentMedication(medications[currentIndex + 1]);
      setUserAnswer("");
      setFeedback(null);
    } else {
      toast.success("Alle Übungen abgeschlossen!");
      navigate("/");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!currentMedication) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">Keine Medikamente verfügbar</p>
          <Button onClick={() => navigate("/")} className="mt-4">Zurück</Button>
        </Card>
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
            <h1 className="text-2xl font-bold">Freies Schreiben - {category}</h1>
            <div className="text-sm text-muted-foreground">
              {currentIndex + 1} / {medications.length}
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-4xl">
        <div className="space-y-8">
          {/* Medication Info Card */}
          <Card className="p-6 bg-primary/5 border-primary/20">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-3xl font-bold text-primary">{currentMedication.german}</h2>
                <Badge variant="outline" className="text-base px-3 py-1">
                  {currentMedication.wirkstoff || "Medikament"}
                </Badge>
              </div>
              {currentMedication.indikation && (
                <p className="text-muted-foreground">
                  <strong>Indikation:</strong> {currentMedication.indikation}
                </p>
              )}
            </div>
          </Card>

          {/* Task Card */}
          <Card className="p-8 space-y-6">
            <div className="space-y-4">
              <h3 className="text-2xl font-bold">Aufgabe:</h3>
              <p className="text-lg leading-relaxed">
                Beraten Sie einen Patienten zu <strong>{currentMedication.german}</strong>. 
                Erklären Sie die wichtigsten Informationen zur Anwendung, Dosierung, möglichen 
                Nebenwirkungen und Lagerung.
              </p>
              
              <div className="bg-muted/50 p-4 rounded-lg space-y-2">
                <p className="text-sm font-medium flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Wichtige Hinweise:
                </p>
                <ul className="text-sm text-muted-foreground space-y-1 ml-6">
                  <li>• Rechtschreib- und Satzbaufehler werden NICHT bewertet</li>
                  <li>• Konzentrieren Sie sich auf den INHALT</li>
                  <li>• Erwähnen Sie: Dosierung, Anwendung, Nebenwirkungen, Lagerung</li>
                  <li>• Verwenden Sie eine patientenfreundliche Sprache</li>
                </ul>
              </div>
            </div>

            <Textarea
              value={userAnswer}
              onChange={(e) => setUserAnswer(e.target.value)}
              placeholder="Beginnen Sie mit: 'Guten Tag, ich erkläre Ihnen jetzt die Anwendung von...'"
              disabled={feedback !== null}
              className="min-h-[300px] text-base"
              data-testid="answer-textarea"
            />

            <div className="flex items-center justify-between text-sm text-muted-foreground">
              <span>{userAnswer.length} Zeichen</span>
              <span>Empfohlen: mindestens 200 Zeichen</span>
            </div>

            {feedback && (
              <Card className="p-6 space-y-4 border-2 border-primary/20">
                <h3 className="font-bold text-2xl flex items-center gap-2">
                  Detailliertes Feedback
                </h3>
                
                {/* Overall Score */}
                <div className="flex items-center gap-4 p-4 bg-primary/10 rounded-lg">
                  <div className="text-4xl font-bold text-primary">
                    {feedback.overall_score}/10
                  </div>
                  <div className="flex-1">
                    <p className="font-medium">Gesamtbewertung</p>
                    <p className="text-sm text-muted-foreground">{feedback.overall_assessment}</p>
                  </div>
                </div>

                {/* Content Analysis */}
                <div className="space-y-3">
                  <h4 className="font-bold text-lg">Inhaltliche Bewertung:</h4>
                  
                  {feedback.mentioned_topics?.map((topic, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <CheckCircle className="w-5 h-5 text-green-500 mt-0.5" />
                      <span>{topic}</span>
                    </div>
                  ))}
                  
                  {feedback.missing_topics?.map((topic, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <AlertCircle className="w-5 h-5 text-orange-500 mt-0.5" />
                      <span><strong>Fehlt:</strong> {topic}</span>
                    </div>
                  ))}
                </div>

                {/* Strengths and Improvements */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <h4 className="font-bold text-green-600">✓ Stärken:</h4>
                    <ul className="space-y-1 text-sm">
                      {feedback.strengths?.map((s, idx) => (
                        <li key={idx}>• {s}</li>
                      ))}
                    </ul>
                  </div>
                  
                  <div className="space-y-2">
                    <h4 className="font-bold text-orange-600">→ Verbesserungen:</h4>
                    <ul className="space-y-1 text-sm">
                      {feedback.improvements?.map((i, idx) => (
                        <li key={idx}>• {i}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                {/* Additional Comments */}
                {feedback.additional_comments && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm">{feedback.additional_comments}</p>
                  </div>
                )}
              </Card>
            )}
          </Card>

          <div className="flex justify-end gap-3">
            {!feedback ? (
              <Button
                onClick={handleSubmit}
                disabled={!userAnswer.trim() || submitting || userAnswer.length < 100}
                size="lg"
                data-testid="submit-btn"
              >
                {submitting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Send className="w-4 h-4 mr-2" />
                )}
                Zur Bewertung absenden
              </Button>
            ) : (
              <Button onClick={handleNext} size="lg" data-testid="next-btn">
                {currentIndex + 1 < medications.length ? "Nächstes Medikament" : "Beenden"}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}