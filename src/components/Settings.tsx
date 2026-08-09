import { HIRAGANA_SETS } from '../kana/hiragana';
import { CharacterSet, getKanaSets } from '../kana/kana';
import { VoiceOption } from '../effects/SpeechSynthesis';
import Gojuuon from './Gojuuon';
import { useState } from 'react';
import { Eye, EyeOff, ExternalLink } from 'lucide-react';
import { AccessibleDialog } from './AccessibleDialog';

const Settings = ({
  level,
  setLevel,
  writingSystem,
  setWritingSystem,
  showKanaDetails,
  setShowKanaDetails,
  speedSetting,
  setSpeedSetting,
  speechEnabled,
  setSpeechEnabled,
  apiKey,
  setApiKey,
  availableVoices,
  selectedVoice,
  setSelectedVoice,
  speakSample,
  onClose
}: {
  level: number;
  setLevel: (level: number) => void;
  writingSystem: CharacterSet;
  setWritingSystem: (writingSystem: CharacterSet) => void;
  showKanaDetails: boolean;
  setShowKanaDetails: (showKanaDetails: boolean) => void;
  speedSetting: 'slow' | 'normal' | 'fast';
  setSpeedSetting: (speed: 'slow' | 'normal' | 'fast') => void;
  speechEnabled: boolean;
  setSpeechEnabled: (enabled: boolean) => void;
  apiKey: string;
  setApiKey: (key: string) => void;
  availableVoices: VoiceOption[];
  selectedVoice: string;
  setSelectedVoice: (voice: string) => void;
  speakSample: (voiceId: string) => void;
  onClose: () => void;
}) => {
  const [showApiKey, setShowApiKey] = useState(false);
  
  const getCharacterStatus = (romaji: string) => {
    const currentKana = getKanaSets(level, writingSystem).find(k => k.romaji === romaji);
    const previousKana = getKanaSets(level - 1, writingSystem).find(k => k.romaji === romaji);

    if (previousKana) return 'previous';
    if (currentKana) return 'current';
    return 'upcoming';
  };

  return (
    <AccessibleDialog labelledBy="settings-dialog-title" onClose={onClose}>
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-[#ded1bd] bg-[#fffdf7] p-6 shadow-2xl">
        <div className="flex justify-between items-center mb-4">
          <h2 id="settings-dialog-title" className="font-display text-2xl text-[#182f46]">Settings</h2>
          <button
            onClick={onClose}
            className="text-[#65717a] hover:text-[#182f46]"
            aria-label="Close settings"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6">
          {/* Level and writing system controls */}
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center space-x-4">
                <label htmlFor="settings-level" className="min-w-24">Level:</label>
                <select
                  id="settings-level"
                  value={level}
                  onChange={(e) => setLevel(Number(e.target.value))}
                  className="flex-grow rounded-xl border border-[#c9bda9] bg-white p-2"
                >
                  {Object.keys(HIRAGANA_SETS).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level {lvl}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label htmlFor="settings-writing-system" className="min-w-24">Writing System:</label>
                <select
                  id="settings-writing-system"
                  value={writingSystem}
                  onChange={(e) => setWritingSystem(e.target.value.toLowerCase() as CharacterSet)}
                  className="flex-grow rounded-xl border border-[#c9bda9] bg-white p-2"
                >
                  <option value="hiragana">Hiragana</option>
                  <option value="katakana">Katakana</option>
                  <option value="both">Both</option>
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label htmlFor="settings-speed" className="min-w-24">Game Speed:</label>
                <select
                  id="settings-speed"
                  value={speedSetting}
                  onChange={(e) => setSpeedSetting(e.target.value as 'slow' | 'normal' | 'fast')}
                  className="flex-grow rounded-xl border border-[#c9bda9] bg-white p-2"
                >
                  <option value="slow">Slow (Beginner)</option>
                  <option value="normal">Normal (Intermediate)</option>
                  <option value="fast">Fast (Advanced)</option>
                </select>
              </div>

              <div className="flex items-center space-x-4">
                <label htmlFor="settings-speech" className="min-w-24">Speech:</label>
                <select
                  id="settings-speech"
                  value={speechEnabled ? 'enabled' : 'disabled'}
                  onChange={(e) => {
                    const enabled = e.target.value === 'enabled';
                    setSpeechEnabled(enabled);
                  }}
                  className="flex-grow rounded-xl border border-[#c9bda9] bg-white p-2"
                >
                  <option value="enabled">Enabled</option>
                  <option value="disabled">Disabled</option>
                </select>
              </div>
            </div>
          </div>
          
          {/* Voice Options */}
          {speechEnabled && (
            <div className="border-t pt-4">
              <h3 className="text-lg font-medium mb-3">Voice Settings</h3>
              
              {/* Voice selector */}
              <div className="flex items-center space-x-4 mb-3">
                <label htmlFor="settings-voice" className="min-w-24">Voice:</label>
                <select
                  id="settings-voice"
                  value={selectedVoice}
                  onChange={(e) => {
                    const newVoice = e.target.value;
                    setSelectedVoice(newVoice);
                    if (newVoice) {
                      speakSample(newVoice);
                    }
                  }}
                  className="flex-grow rounded-xl border border-[#c9bda9] bg-white p-2"
                  disabled={availableVoices.length === 0}
                >
                  {availableVoices.length === 0 ? (
                    <option value="">No voices available</option>
                  ) : (
                    <>
                      {apiKey && (
                        <>
                          <optgroup label="ElevenLabs Voices that support Japanese">
                            {(() => {
                              const japaneseVoices = availableVoices
                                .filter(voice => voice.supportsJapanese && voice.provider === "elevenlabs");
                              
                              if (japaneseVoices.length === 0) {
                                return (
                                  <option disabled value="">
                                    No Japanese ElevenLabs voices available
                                  </option>
                                );
                              }
                              
                              return japaneseVoices.map((voice) => (
                                <option key={voice.id} value={voice.id}>
                                  {voice.name || "Unnamed Voice"}
                                </option>
                              ));
                            })()}
                          </optgroup>
                          
                          <optgroup label="Other ElevenLabs Voices">
                            {(() => {
                              const otherVoices = availableVoices
                                .filter(voice => !voice.supportsJapanese && voice.provider === "elevenlabs");
                              
                              if (otherVoices.length === 0) {
                                return (
                                  <option disabled value="">
                                    No other ElevenLabs voices available
                                  </option>
                                );
                              }
                              
                              return otherVoices.map((voice) => (
                                <option key={voice.id} value={voice.id}>
                                  {voice.name || "Unnamed Voice"}
                                </option>
                              ));
                            })()}
                          </optgroup>
                        </>
                      )}
                      
                      <optgroup label="Browser Voices that support Japanese">
                        {(() => {
                          const japaneseVoices = availableVoices
                            .filter(voice => voice.supportsJapanese && voice.provider === "browser");
                          
                          if (japaneseVoices.length === 0) {
                            return (
                              <option disabled value="">
                                No Japanese browser voices available
                              </option>
                            );
                          }
                          
                          return japaneseVoices.map((voice) => (
                            <option key={voice.id} value={voice.id}>
                              {voice.name || "Unnamed Voice"}
                            </option>
                          ));
                        })()}
                      </optgroup>
                      
                      <optgroup label="Other Browser Voices">
                        {(() => {
                          const otherVoices = availableVoices
                            .filter(voice => !voice.supportsJapanese && voice.provider === "browser");
                          
                          if (otherVoices.length === 0) {
                            return (
                              <option disabled value="">
                                No other browser voices available
                              </option>
                            );
                          }
                          
                          return otherVoices.map((voice) => (
                            <option key={voice.id} value={voice.id}>
                              {voice.name || "Unnamed Voice"}
                            </option>
                          ));
                        })()}
                      </optgroup>
                    </>
                  )}
                </select>
              </div>
              
              {/* ElevenLabs API Key */}
              <div className="mt-4">
                <div className="flex items-start mb-2">
                  <label htmlFor="settings-api-key" className="min-w-24 mt-2">ElevenLabs API Key:</label>
                  <div className="flex-grow space-y-2">
                    <div className="flex items-center">
                      <input
                        id="settings-api-key"
                        type={showApiKey ? "text" : "password"}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Enter your ElevenLabs API key"
                        className="flex-grow rounded-xl border border-[#c9bda9] bg-white p-2"
                      />
                      <button
                        type="button"
                        onClick={() => setShowApiKey(!showApiKey)}
                        className="ml-2 p-2 text-[#65717a] hover:text-[#182f46]"
                        aria-label={showApiKey ? "Hide API key" : "Show API key"}
                      >
                        {showApiKey ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <div className="text-sm text-[#65717a]">
                      <a
                        href="https://elevenlabs.io/speech-synthesis"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center text-[#b54735] hover:text-[#8f382b]"
                      >
                        Get an ElevenLabs API key <ExternalLink size={14} className="ml-1" />
                      </a>
                      <p className="mt-1">
                        Adding an API key enables high-quality Japanese voice synthesis.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Character count summary */}
          <div className="border-t pt-4">
            <div className="flex items-center space-x-2">
              <span className="font-medium">
                Currently practicing {getKanaSets(level, writingSystem).length} characters
              </span>
              <button
                onClick={() => setShowKanaDetails(!showKanaDetails)}
                className="text-sm font-semibold text-[#b54735] underline hover:text-[#8f382b]"
              >
                {showKanaDetails ? 'Hide details' : 'Show details'}
              </button>
            </div>

            {/* Expandable character details */}
            {showKanaDetails && (
              <div className="mt-4 rounded-xl border border-[#ddd2c2] bg-[#f5f0e7] p-4">
                <Gojuuon
                  getCharacterStatus={getCharacterStatus}
                  writingSystem={writingSystem}
                />
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="rounded-xl bg-[#b54735] px-5 py-2 font-bold text-white hover:bg-[#9f392b]"
          >
            Close
          </button>
        </div>
      </div>
    </AccessibleDialog>
  );
};

export default Settings;
