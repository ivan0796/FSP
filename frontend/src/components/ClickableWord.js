import { useState } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Volume2, Loader2, Languages } from "lucide-react";
import axios from "axios";
import { toast } from "sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export default function ClickableWord({ word, language, className = "" }) {
  const [open, setOpen] = useState(false);
  const [translation, setTranslation] = useState(null);
  const [phonetic, setPhonetic] = useState(null);
  const [loading, setLoading] = useState(false);
  const [playingAudio, setPlayingAudio] = useState(false);

  const handleClick = async () => {
    if (!translation) {
      setLoading(true);
      try {
        const response = await axios.post(`${API}/translate`, {
          text: word,
          target_language: language
        });
        setTranslation(response.data.translated);
        setPhonetic(response.data.phonetic);
      } catch (error) {
        toast.error("Übersetzung fehlgeschlagen");
      } finally {
        setLoading(false);
      }
    }
    setOpen(true);
  };

  const handlePlayAudio = async (e) => {
    e.stopPropagation();
    if (playingAudio) return;
    
    setPlayingAudio(true);
    try {
      // Use Google Cloud TTS via backend
      const response = await axios.post(`${API}/tts`, { text: word });
      
      // Check if audio is available
      if (!response.data.audio_base64 || response.data.audio_base64 === "") {
        toast.info("Audio-Aussprache nicht verfügbar");
        setPlayingAudio(false);
        return;
      }
      
      // Play audio
      const audio = new Audio(`data:audio/mp3;base64,${response.data.audio_base64}`);
      audio.play();
      audio.onended = () => setPlayingAudio(false);
      audio.onerror = () => {
        toast.error("Aussprache fehlgeschlagen");
        setPlayingAudio(false);
      };
    } catch (error) {
      console.error("TTS error:", error);
      toast.error("Aussprache nicht verfügbar");
      setPlayingAudio(false);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <span
          className={`clickable-word inline-block ${className}`}
          onClick={handleClick}
          data-testid={`clickable-word-${word}`}
        >
          {word}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-80" data-testid="word-popover">
        {loading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="w-6 h-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h4 className="font-bold text-lg mb-1">{word}</h4>
                {phonetic && (
                  <p className="text-sm font-mono text-muted-foreground mb-2">
                    {phonetic}
                  </p>
                )}
              </div>
              <Button
                size="icon"
                variant="ghost"
                onClick={handlePlayAudio}
                disabled={playingAudio}
                data-testid="popover-audio-btn"
              >
                {playingAudio ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </Button>
            </div>

            {translation && (
              <div className="pt-3 border-t">
                <div className="flex items-center gap-2 mb-1">
                  <Languages className="w-4 h-4 text-secondary" />
                  <span className="text-sm font-medium text-muted-foreground">
                    Übersetzung:
                  </span>
                </div>
                <p className="text-lg font-medium text-secondary">
                  {translation}
                </p>
              </div>
            )}
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}
