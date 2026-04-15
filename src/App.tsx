/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  ChefHat, 
  Image as ImageIcon, 
  Loader2, 
  Menu as MenuIcon, 
  Sparkles, 
  Trash2, 
  Download,
  Settings2,
  CheckCircle2,
  ChevronRight,
  UtensilsCrossed
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Dish, PhotographyStyle, Resolution, GeneratedImage } from './types';
import { parseMenu, generateImagePrompt, generateDishImage } from './lib/gemini';

const SAMPLE_MENU = `Starters:
- Truffle Arancini: Crispy risotto balls with black truffle and mozzarella.
- Burrata Salad: Fresh burrata with heirloom tomatoes, basil oil, and balsamic glaze.

Main Courses:
- Pan-Seared Scallops: With cauliflower purée, crispy pancetta, and lemon butter.
- Wagyu Beef Burger: Caramelized onions, aged cheddar, and truffle aioli on a brioche bun.

Desserts:
- Chocolate Fondant: Warm chocolate cake with a molten center and vanilla bean gelato.
- Lemon Tart: Zesty lemon curd in a shortcrust pastry with toasted meringue.`;

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

export default function App() {
  const [menuText, setMenuText] = useState('');
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [isParsing, setIsParsing] = useState(false);
  const [style, setStyle] = useState<PhotographyStyle>('Rustic/Dark');
  const [resolution, setResolution] = useState<Resolution>('1K');
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [generatingIds, setGeneratingIds] = useState<Set<string>>(new Set());
  const [step, setStep] = useState<'input' | 'process'>('input');
  const [hasApiKey, setHasApiKey] = useState<boolean | null>(null);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio) {
        const selected = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(selected);
      } else {
        setHasApiKey(true); // Fallback for local dev if not in AI Studio
      }
    };
    checkKey();
  }, []);

  const handleSelectKey = async () => {
    if (window.aistudio) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true); // Assume success per instructions
    }
  };

  const handleParseMenu = async () => {
    if (!menuText.trim()) return;
    setIsParsing(true);
    try {
      const parsedDishes = await parseMenu(menuText);
      setDishes(parsedDishes);
      setStep('process');
    } catch (error) {
      console.error("Error parsing menu:", error);
    } finally {
      setIsParsing(false);
    }
  };

  const handleGenerateImage = async (dish: Dish) => {
    if (generatingIds.has(dish.id)) return;
    
    // Check if key is selected before generating
    if (!hasApiKey && window.aistudio) {
      await handleSelectKey();
    }

    setGeneratingIds(prev => new Set(prev).add(dish.id));
    try {
      const prompt = await generateImagePrompt(dish, style);
      const imageUrl = await generateDishImage(prompt, resolution);
      
      if (imageUrl) {
        const newImage: GeneratedImage = {
          dishId: dish.id,
          url: imageUrl,
          prompt,
          style,
          resolution
        };
        setGeneratedImages(prev => [newImage, ...prev]);
      }
    } catch (error: any) {
      console.error("Error generating image for dish:", dish.name, error);
      if (error.message === "API_KEY_RESET_REQUIRED") {
        setHasApiKey(false);
        await handleSelectKey();
      }
    } finally {
      setGeneratingIds(prev => {
        const next = new Set(prev);
        next.delete(dish.id);
        return next;
      });
    }
  };

  const handleGenerateAll = async () => {
    for (const dish of dishes) {
      if (!generatedImages.find(img => img.dishId === dish.id)) {
        await handleGenerateImage(dish);
      }
    }
  };

  const reset = () => {
    setMenuText('');
    setDishes([]);
    setGeneratedImages([]);
    setStep('input');
  };

  return (
    <div className="min-h-screen bg-background text-foreground font-sans selection:bg-primary/30 flex flex-col">
      {/* Header */}
      <header className="px-10 py-6 border-b border-border flex justify-between items-center bg-background">
        <div className="font-serif italic text-xl tracking-wider text-primary">LUX&bull;PLATE</div>
        <div className="flex items-center gap-6">
          <span className="font-medium text-xs text-muted-foreground uppercase tracking-[0.2em]">
            {step === 'input' ? 'New Project' : 'Active Menu: L\'Enoteca Summer 2024'}
          </span>
          {hasApiKey === false && (
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleSelectKey}
              className="border-primary text-primary hover:bg-primary/10 text-[10px] uppercase tracking-widest font-bold h-8 px-4"
            >
              Configure API Key
            </Button>
          )}
        </div>
        <div className="text-[12px] opacity-80 text-muted-foreground">
          Chef Marco &mdash; Platinum Plan
        </div>
      </header>

      {/* Style Bar (Only in process step) */}
      {step === 'process' && (
        <section className="bg-secondary px-10 py-4 flex items-center justify-between border-b border-border">
          <div className="flex gap-2 bg-black p-1 rounded-lg">
            {(['Rustic/Dark', 'Bright/Modern', 'Social Media'] as PhotographyStyle[]).map((s) => (
              <button
                key={s}
                onClick={() => setStyle(s)}
                className={`px-5 py-2 rounded-md text-[12px] font-semibold transition-all uppercase tracking-tight ${
                  style === s 
                    ? 'bg-card text-foreground shadow-lg' 
                    : 'bg-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <div className="flex gap-4">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={reset}
              className="border-border bg-transparent text-foreground hover:bg-card text-[13px] font-semibold px-6 h-10"
            >
              Edit Menu Text
            </Button>
            <Button 
              size="sm" 
              onClick={handleGenerateAll}
              disabled={generatingIds.size > 0}
              className="bg-primary text-white hover:bg-primary/90 text-[13px] font-semibold px-6 h-10"
            >
              Generate All Photos
            </Button>
          </div>
        </section>
      )}

      <main className="flex-1 p-10">
        <AnimatePresence mode="wait">
          {step === 'input' ? (
            <motion.div
              key="input-step"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="max-w-2xl mx-auto space-y-10 py-12"
            >
              <div className="text-center space-y-6">
                <div className="inline-block px-3 py-1 border border-border text-muted-foreground text-[10px] uppercase tracking-[0.3em] font-bold">
                  AI-Powered Studio
                </div>
                <h2 className="text-5xl font-light tracking-tight leading-tight">
                  Professional photography <br />
                  <span className="italic font-serif text-primary">without the studio.</span>
                </h2>
                <p className="text-muted-foreground text-lg max-w-lg mx-auto font-light">
                  Upload your menu text and let our AI photographer generate high-end visuals for every dish.
                </p>
              </div>

              <Card className="bg-card border-border shadow-2xl overflow-hidden rounded-none">
                <CardHeader className="bg-secondary/50 border-b border-border py-4">
                  <CardTitle className="text-[11px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                    <MenuIcon className="w-3 h-3" />
                    Menu Content
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-8 space-y-6">
                  <div className="space-y-3">
                    <Label htmlFor="menu-text" className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">Paste your menu here</Label>
                    <Textarea
                      id="menu-text"
                      placeholder="e.g. Grilled Salmon with asparagus..."
                      className="min-h-[250px] bg-background border-border focus-visible:ring-primary rounded-none resize-none text-foreground placeholder:text-muted-foreground/30"
                      value={menuText}
                      onChange={(e) => setMenuText(e.target.value)}
                    />
                  </div>
                  <div className="flex justify-between items-center">
                    <Button 
                      variant="link" 
                      className="text-primary text-[11px] uppercase tracking-widest p-0 h-auto font-bold"
                      onClick={() => setMenuText(SAMPLE_MENU)}
                    >
                      Use sample menu
                    </Button>
                    <p className="text-[10px] text-muted-foreground/50 uppercase tracking-widest font-medium">Supports text, lists, and descriptions</p>
                  </div>
                </CardContent>
                <CardFooter className="bg-secondary/50 border-t border-border p-6">
                  <Button 
                    className="w-full bg-primary hover:bg-primary/90 text-white h-14 rounded-none text-sm font-bold uppercase tracking-[0.2em]"
                    disabled={!menuText.trim() || isParsing}
                    onClick={handleParseMenu}
                  >
                    {isParsing ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Analyzing Menu...
                      </>
                    ) : (
                      <>
                        Analyze Menu
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </>
                    )}
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              key="process-step"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
            >
              {dishes.map((dish) => {
                const generated = generatedImages.find(img => img.dishId === dish.id);
                const isGenerating = generatingIds.has(dish.id);

                return (
                  <Card key={dish.id} className="bg-card border-border rounded-none overflow-hidden flex flex-col group">
                    <div className="aspect-[4/5] relative bg-[#111] overflow-hidden border-b border-border flex items-center justify-center">
                      {generated ? (
                        <>
                          <img 
                            src={generated.url} 
                            alt={dish.name} 
                            className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <Button size="sm" className="bg-primary text-white hover:bg-primary/90 rounded-none h-10 px-6" asChild>
                              <a href={generated.url} download={`${dish.name.replace(/\s+/g, '-').toLowerCase()}.png`}>
                                <Download className="w-4 h-4 mr-2" />
                                Download
                              </a>
                            </Button>
                          </div>
                        </>
                      ) : isGenerating ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                          <Loader2 className="w-8 h-8 animate-spin text-primary" />
                          <div className="space-y-1">
                            <p className="text-[10px] uppercase tracking-[0.2em] font-bold text-primary">Photographing</p>
                            <p className="text-[9px] text-muted-foreground uppercase tracking-widest">Setting up the lights</p>
                          </div>
                        </div>
                      ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4">
                          <div className="opacity-10 rotate-[-45deg] font-serif text-4xl select-none">PLATE</div>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="text-primary hover:text-primary hover:bg-primary/10 rounded-none uppercase text-[10px] tracking-widest font-bold"
                            onClick={() => handleGenerateImage(dish)}
                          >
                            Generate Photo
                          </Button>
                        </div>
                      )}
                    </div>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="flex justify-between items-start gap-2 mb-2">
                        <h3 className="font-serif text-lg text-foreground leading-tight">{dish.name}</h3>
                      </div>
                      <div className="text-[11px] text-muted-foreground uppercase tracking-widest flex justify-between mt-auto">
                        <span>{dish.category || 'Dish'}</span>
                        <span className="text-primary/50">ID: {dish.id.slice(0, 4)}</span>
                      </div>
                      <div className={`text-[10px] px-2 py-0.5 rounded-full self-start mt-4 uppercase tracking-widest font-bold ${
                        generated 
                          ? 'bg-primary/20 text-primary' 
                          : 'bg-white/5 text-muted-foreground'
                      }`}>
                        {generated ? 'Processed' : isGenerating ? 'In Progress' : 'Ready'}
                      </div>
                    </div>
                  </Card>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer */}
      <footer className="px-10 py-4 bg-secondary border-t border-border flex justify-between items-center text-[11px] text-muted-foreground">
        <div className="flex items-center gap-2">
          <div className="w-1.5 h-1.5 rounded-full bg-[#4CAF50] shadow-[0_0_8px_rgba(76,175,80,0.5)]" />
          <span className="uppercase tracking-widest font-medium">AI Rendering Engine Online &bull; v2.4 "Lumière"</span>
        </div>
        <div className="uppercase tracking-widest font-medium">
          {generatedImages.length} of {dishes.length} images generated &bull; 4K resolution export active
        </div>
      </footer>
    </div>
  );
}
