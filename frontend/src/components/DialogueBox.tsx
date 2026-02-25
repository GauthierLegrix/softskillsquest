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

// Player avatar sprites mapping
const PLAYER_AVATARS: { [key: string]: any } = {
  'homme_1': require('../../assets/images/player_avatars/homme_1.png'),
  'homme_2': require('../../assets/images/player_avatars/homme_2.png'),
  'homme_3': require('../../assets/images/player_avatars/homme_3.png'),
  'homme_4': require('../../assets/images/player_avatars/homme_4.png'),
  'femme_1': require('../../assets/images/player_avatars/femme_1.png'),
  'femme_2': require('../../assets/images/player_avatars/femme_2.png'),
  'femme_3': require('../../assets/images/player_avatars/femme_3.png'),
  'femme_4': require('../../assets/images/player_avatars/femme_4.png'),
};

interface DialogueBoxProps {
  dialogue?: DialogueLine;
  choices?: Choice[];
  prompt?: string;
  npcs: NPC[];
  playerName: string;
  playerAvatar?: string;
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
  playerAvatar,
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
  
  // Render dialogue mode - Comic book style
  if (dialogue) {
    const isPlayer = dialogue.speaker === 'PLAYER';
    const npc = !isPlayer ? getNPC(dialogue.speaker) : null;
    const speakerName = isPlayer ? playerName : (npc?.name || 'Inconnu');
    const npcSprite = npc ? NPC_SPRITES[npc.npc_id] : null;
    const playerSprite = playerAvatar ? PLAYER_AVATARS[playerAvatar] : null;
    
    return (
      <TouchableOpacity 
        style={styles.comicContainer} 
        onPress={onAdvance}
        activeOpacity={0.9}
      >
        {/* Comic style speech bubble */}
        <View style={[
          styles.speechBubbleWrapper,
          isPlayer ? styles.playerBubbleWrapper : styles.npcBubbleWrapper
        ]}>
          {/* Avatar */}
          <View style={[
            styles.avatarContainer,
            isPlayer ? styles.avatarRight : styles.avatarLeft
          ]}>
            {isPlayer ? (
              playerSprite ? (
                <Image source={playerSprite} style={styles.avatarImage} />
              ) : (
                <TopDownAvatar color={COLORS.primary} size={30} isPlayer />
              )
            ) : (
              npcSprite ? (
                <Image source={npcSprite} style={styles.avatarImage} />
              ) : (
                <TopDownAvatar color={npc?.avatar_color || '#666'} size={30} />
              )
            )}
          </View>
          
          {/* Speech Bubble */}
          <View style={[
            styles.speechBubble,
            isPlayer ? styles.playerBubble : styles.npcBubble
          ]}>
            {/* Bubble tail/pointer */}
            <View style={[
              styles.bubbleTail,
              isPlayer ? styles.tailRight : styles.tailLeft
            ]} />
            
            {/* Speaker name */}
            <Text style={[
              styles.speakerName,
              isPlayer ? styles.playerName : styles.npcName
            ]}>
              {speakerName}
            </Text>
            
            {/* Dialogue text */}
            <Text style={styles.dialogueText}>{dialogue.text}</Text>
            
            {/* Continue hint */}
            <View style={styles.continueHint}>
              <Ionicons name="chevron-forward" size={14} color={isPlayer ? COLORS.primary : '#666'} />
              <Text style={[
                styles.continueText,
                { color: isPlayer ? COLORS.primary : '#666' }
              ]}>
                Toucher pour continuer
              </Text>
            </View>
          </View>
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
  // Comic book style container
  comicContainer: {
    width: '100%',
  },
  speechBubbleWrapper: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: SPACING.sm,
  },
  npcBubbleWrapper: {
    flexDirection: 'row',
  },
  playerBubbleWrapper: {
    flexDirection: 'row-reverse',
  },
  
  // Avatar styles
  avatarContainer: {
    marginBottom: 8,
  },
  avatarLeft: {
    marginRight: -8,
    zIndex: 1,
  },
  avatarRight: {
    marginLeft: -8,
    zIndex: 1,
  },
  avatarImage: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
    borderColor: COLORS.white,
    resizeMode: 'contain',
  },
  
  // Speech bubble styles
  speechBubble: {
    flex: 1,
    borderRadius: 20,
    padding: SPACING.md,
    paddingTop: SPACING.sm,
    minHeight: 80,
    position: 'relative',
  },
  npcBubble: {
    backgroundColor: COLORS.white,
    borderWidth: 3,
    borderColor: '#333',
    marginLeft: 12,
    borderBottomLeftRadius: 8,
  },
  playerBubble: {
    backgroundColor: '#E8F5E9',
    borderWidth: 3,
    borderColor: COLORS.primary,
    marginRight: 12,
    borderBottomRightRadius: 8,
  },
  
  // Bubble tail (pointer)
  bubbleTail: {
    position: 'absolute',
    bottom: 12,
    width: 0,
    height: 0,
    borderStyle: 'solid',
  },
  tailLeft: {
    left: -15,
    borderWidth: 10,
    borderColor: 'transparent',
    borderRightColor: '#333',
    borderLeftWidth: 0,
  },
  tailRight: {
    right: -15,
    borderWidth: 10,
    borderColor: 'transparent',
    borderLeftColor: COLORS.primary,
    borderRightWidth: 0,
  },
  
  // Text styles
  speakerName: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    marginBottom: SPACING.xs,
  },
  npcName: {
    color: '#333',
  },
  playerName: {
    color: COLORS.primary,
    textAlign: 'right',
  },
  dialogueText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.md,
    color: '#222',
    lineHeight: 22,
  },
  continueHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: SPACING.sm,
  },
  continueText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.xs,
    marginLeft: 4,
  },
  
  // Choice mode styles
  choiceContainer: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    padding: SPACING.md,
    borderWidth: 3,
    borderColor: '#333',
    maxHeight: 400,
  },
  promptText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: '#333',
    marginBottom: SPACING.md,
    textAlign: 'center',
  },
  choicesScroll: {
    maxHeight: 320,
  },
  choiceButton: {
    backgroundColor: '#f5f5f5',
    borderRadius: 12,
    padding: 14,
    marginBottom: 10,
    borderWidth: 2,
    borderColor: '#333',
  },
  choiceButtonLocked: {
    borderColor: '#999',
    opacity: 0.6,
  },
  conditionBadge: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xs,
    marginBottom: 6,
  },
  conditionMet: {
    color: COLORS.success,
  },
  conditionNotMet: {
    color: COLORS.error,
  },
  choiceText: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.md,
    color: '#222',
    lineHeight: 20,
  },
  choiceTextLocked: {
    color: '#888',
  },
});
