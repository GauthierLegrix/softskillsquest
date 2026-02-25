import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image } from 'react-native';
import { TopDownAvatar } from './TopDownAvatar';
import { NPC, DialogueLine, Choice } from '../types/game';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, SPACING } from '../theme/colors';

// NPC Sprites mapping
const NPC_SPRITES: { [key: string]: any } = {
  NPC_MARC_SENIOR: require('../../assets/images/npcs/marc_senior.png'),
  NPC_SARAH_MANAGER: require('../../assets/images/npcs/sarah_manager.png'),
  NPC_JULIEN_JUNIOR: require('../../assets/images/npcs/julien_junior.png'),
  NPC_AMINA_RH: require('../../assets/images/npcs/amina_rh.png'),
  NPC_THOMAS_CEO: require('../../assets/images/npcs/thomas_ceo.png'),
  NPC_CLARA_COMM: require('../../assets/images/npcs/clara_comm.png'),
  NPC_HUGO_IT: require('../../assets/images/npcs/hugo_it.png'),
  NPC_LEA_COMMERCIAL: require('../../assets/images/npcs/lea_commercial.png'),
  NPC_ANTOINE_FINANCE: require('../../assets/images/npcs/antoine_finance.png'),
  NPC_SOFIA_CONSULTANT: require('../../assets/images/npcs/sofia_consultant.png'),
  NPC_LUCAS_DISCRET: require('../../assets/images/npcs/lucas_discret.png'),
  NPC_EMMA_BIENETRE: require('../../assets/images/npcs/emma_bienetre.png'),
};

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
    const speakerColor = isPlayer ? COLORS.primary : (npc?.avatar_color || '#666666');
    const npcSprite = npc ? NPC_SPRITES[npc.npc_id] : null;
    
    return (
      <TouchableOpacity 
        style={styles.dialogueContainer} 
        onPress={onAdvance}
        activeOpacity={0.9}
      >
        <View style={styles.speakerRow}>
          {!isPlayer && npcSprite ? (
            <Image source={npcSprite} style={styles.speakerAvatar} />
          ) : (
            <TopDownAvatar 
              color={speakerColor} 
              size={40}
              isPlayer={isPlayer}
            />
          )}
          <Text style={[styles.speakerName, { color: speakerColor }]}>
            {speakerName}
          </Text>
        </View>
        <Text style={styles.dialogueText}>{dialogue.text}</Text>
        <View style={styles.continueHint}>
          <Ionicons name="chevron-forward" size={16} color={COLORS.primary} />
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
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  speakerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  speakerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  speakerName: {
    fontSize: FONTS.sizes.lg,
    fontWeight: 'bold',
    marginLeft: SPACING.md,
  },
  dialogueText: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.textPrimary,
    lineHeight: 24,
  },
  continueHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: SPACING.md,
  },
  continueText: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.primary,
    marginLeft: 4,
  },
  choiceContainer: {
    backgroundColor: COLORS.backgroundCard,
    borderRadius: 12,
    padding: SPACING.md,
    borderWidth: 2,
    borderColor: COLORS.primary,
    maxHeight: 400,
  },
  promptText: {
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  choicesScroll: {
    maxHeight: 320,
  },
  choiceButton: {
    backgroundColor: COLORS.backgroundLight,
    borderRadius: 8,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: COLORS.primary,
  },
  choiceButtonLocked: {
    borderColor: COLORS.textSecondary,
    opacity: 0.6,
  },
  conditionBadge: {
    fontSize: FONTS.sizes.xs,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  conditionMet: {
    color: COLORS.success,
  },
  conditionNotMet: {
    color: COLORS.error,
  },
  choiceText: {
    fontSize: FONTS.sizes.md,
    color: COLORS.textPrimary,
    lineHeight: 20,
  },
  choiceTextLocked: {
    color: COLORS.textSecondary,
  },
});
