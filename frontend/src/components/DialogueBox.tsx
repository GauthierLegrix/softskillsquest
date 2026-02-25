import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { PixelAvatar } from './PixelAvatar';
import { NPC, DialogueLine, Choice } from '../types/game';
import { Ionicons } from '@expo/vector-icons';

interface DialogueBoxProps {
  dialogue?: DialogueLine;
  choices?: Choice[];
  prompt?: string;
  npcs: NPC[];
  playerName: string;
  playerStats?: Record<string, number>;
  playerTalents?: string[];
  onAdvance?: () => void;
  onSelectChoice?: (choice: Choice) => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  dialogue,
  choices,
  prompt,
  npcs,
  playerName,
  playerStats = {},
  playerTalents = [],
  onAdvance,
  onSelectChoice,
}) => {
  const getNPC = (npcId: string) => npcs.find(n => n.npc_id === npcId);
  
  const isChoiceAvailable = (choice: Choice): boolean => {
    if (!choice.conditions || choice.conditions.length === 0) return true;
    
    return choice.conditions.every(condition => {
      if (condition.type === 'STAT_MIN') {
        const statValue = playerStats[condition.stat?.toLowerCase() || ''] || 0;
        return statValue >= (condition.value || 0);
      }
      if (condition.type === 'HAS_TALENT') {
        return playerTalents.includes(condition.talent_id || '');
      }
      return true;
    });
  };
  
  const getConditionText = (choice: Choice): string | null => {
    if (!choice.conditions || choice.conditions.length === 0) return null;
    
    const cond = choice.conditions[0];
    if (cond.type === 'STAT_MIN') {
      return `[${cond.stat} ${cond.value}+]`;
    }
    if (cond.type === 'HAS_TALENT') {
      return `[Talent requis]`;
    }
    return null;
  };
  
  // Render dialogue mode
  if (dialogue) {
    const isPlayer = dialogue.speaker === 'PLAYER';
    const npc = !isPlayer ? getNPC(dialogue.speaker) : null;
    const speakerName = isPlayer ? playerName : (npc?.name || 'Inconnu');
    const speakerColor = isPlayer ? '#4CAF50' : (npc?.avatar_color || '#666666');
    
    return (
      <TouchableOpacity 
        style={styles.dialogueContainer} 
        onPress={onAdvance}
        activeOpacity={0.9}
      >
        <View style={styles.speakerRow}>
          <PixelAvatar 
            color={speakerColor} 
            size={40} 
            emote={dialogue.emote}
          />
          <Text style={[styles.speakerName, { color: speakerColor }]}>
            {speakerName}
          </Text>
        </View>
        <Text style={styles.dialogueText}>{dialogue.text}</Text>
        <View style={styles.continueHint}>
          <Ionicons name="chevron-forward" size={16} color="#888" />
          <Text style={styles.continueText}>Toucher pour continuer</Text>
        </View>
      </TouchableOpacity>
    );
  }
  
  // Render choice mode
  if (choices && prompt) {
    return (
      <View style={styles.choiceContainer}>
        <Text style={styles.promptText}>{prompt}</Text>
        <ScrollView style={styles.choicesScroll}>
          {choices.map((choice) => {
            const available = isChoiceAvailable(choice);
            const conditionText = getConditionText(choice);
            
            return (
              <TouchableOpacity
                key={choice.id}
                style={[
                  styles.choiceButton,
                  !available && styles.choiceButtonLocked,
                ]}
                onPress={() => available && onSelectChoice?.(choice)}
                disabled={!available}
                activeOpacity={0.7}
              >
                {conditionText && (
                  <Text style={[
                    styles.conditionBadge,
                    available ? styles.conditionMet : styles.conditionNotMet
                  ]}>
                    {conditionText}
                  </Text>
                )}
                <Text style={[
                  styles.choiceText,
                  !available && styles.choiceTextLocked,
                ]}>
                  {choice.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  }
  
  return null;
};

const styles = StyleSheet.create({
  dialogueContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#444',
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  speakerName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginLeft: 12,
  },
  dialogueText: {
    fontSize: 16,
    color: '#FFFFFF',
    lineHeight: 24,
  },
  continueHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 12,
  },
  continueText: {
    fontSize: 12,
    color: '#888',
    marginLeft: 4,
  },
  choiceContainer: {
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 2,
    borderColor: '#666',
    maxHeight: 400,
  },
  promptText: {
    fontSize: 16,
    color: '#FFD700',
    fontWeight: 'bold',
    marginBottom: 16,
    textAlign: 'center',
  },
  choicesScroll: {
    maxHeight: 320,
  },
  choiceButton: {
    backgroundColor: '#1a1a2e',
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  choiceButtonLocked: {
    borderColor: '#666',
    opacity: 0.6,
  },
  conditionBadge: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  conditionMet: {
    color: '#4CAF50',
  },
  conditionNotMet: {
    color: '#FF5722',
  },
  choiceText: {
    fontSize: 14,
    color: '#FFFFFF',
    lineHeight: 20,
  },
  choiceTextLocked: {
    color: '#888',
  },
});
