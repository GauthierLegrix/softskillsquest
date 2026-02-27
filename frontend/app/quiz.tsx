import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Polygon, Circle, Line, Text as SvgText, G } from 'react-native-svg';
import api from '../src/services/api';
import { COLORS, FONTS, SPACING } from '../src/theme/colors';
import { useGameStore } from '../src/store/gameStore';

const { width } = Dimensions.get('window');

interface Question {
  id: string;
  text: string;
  choices: { id: string; text: string }[];
}

interface QuizResult {
  skill: string;
  score: number;
  level: string;
  emoji: string;
}

// Radar Chart Component - Spider Web style
const RadarChart = ({ data, size = 280 }: { data: Record<string, { score: number }>; size?: number }) => {
  const skills = Object.keys(data);
  const numSkills = skills.length;
  const centerX = size / 2;
  const centerY = size / 2;
  const maxRadius = size / 2 - 50;
  
  // Calculate points for each skill
  const getPoint = (index: number, value: number, maxValue: number = 20) => {
    const angle = (Math.PI * 2 * index) / numSkills - Math.PI / 2;
    const radius = (value / maxValue) * maxRadius;
    return {
      x: centerX + radius * Math.cos(angle),
      y: centerY + radius * Math.sin(angle)
    };
  };
  
  // Create polygon points for the data
  const dataPoints = skills.map((skill, i) => {
    const point = getPoint(i, data[skill].score);
    return `${point.x},${point.y}`;
  }).join(' ');
  
  // Create background grid levels (spider web rings)
  const gridLevels = [4, 8, 12, 16, 20];
  
  // Skill labels with shorter names
  const skillLabels: Record<string, string> = {
    communication: 'Comm.',
    leadership: 'Leader.',
    resilience: 'Résil.',
    influence: 'Influ.',
    organisation: 'Orga.',
    relationnel: 'Relat.',
    analyse: 'Analyse',
    adaptabilite: 'Adapt.'
  };
  
  return (
    <Svg width={size} height={size}>
      {/* Spider web background - concentric polygons */}
      {gridLevels.map((level) => {
        const points = skills.map((_, i) => {
          const point = getPoint(i, level);
          return `${point.x},${point.y}`;
        }).join(' ');
        return (
          <Polygon
            key={level}
            points={points}
            fill="none"
            stroke="#555"
            strokeWidth={1}
          />
        );
      })}
      
      {/* Spider web spokes - axis lines from center to each vertex */}
      {skills.map((_, i) => {
        const point = getPoint(i, 20);
        return (
          <Line
            key={i}
            x1={centerX}
            y1={centerY}
            x2={point.x}
            y2={point.y}
            stroke="#555"
            strokeWidth={1}
          />
        );
      })}
      
      {/* Data polygon - orange fill */}
      <Polygon
        points={dataPoints}
        fill="#FF6B00"
        fillOpacity={0.35}
        stroke="#FF6B00"
        strokeWidth={2.5}
      />
      
      {/* Data points - orange circles */}
      {skills.map((skill, i) => {
        const point = getPoint(i, data[skill].score);
        return (
          <Circle
            key={skill}
            cx={point.x}
            cy={point.y}
            r={5}
            fill="#FF6B00"
          />
        );
      })}
      
      {/* Labels */}
      {skills.map((skill, i) => {
        const labelPoint = getPoint(i, 24);
        const angle = (Math.PI * 2 * i) / numSkills - Math.PI / 2;
        const textAnchor = Math.abs(angle) < 0.1 || Math.abs(angle - Math.PI) < 0.1 
          ? 'middle' 
          : angle > -Math.PI / 2 && angle < Math.PI / 2 ? 'start' : 'end';
        
        return (
          <SvgText
            key={skill}
            x={labelPoint.x}
            y={labelPoint.y}
            fontSize={10}
            fill="#fff"
            textAnchor={textAnchor}
            alignmentBaseline="middle"
          >
            {skillLabels[skill] || skill}
          </SvgText>
        );
      })}
    </Svg>
  );
};

export default function QuizScreen() {
  const router = useRouter();
  const { loadPlayer } = useGameStore();
  const [showIntro, setShowIntro] = useState(true);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [results, setResults] = useState<any>(null);
  
  const loadQuiz = async () => {
    setIsLoading(true);
    try {
      const response = await api.get('/quiz');
      setQuestions(response.data.questions);
    } catch (error) {
      console.error('Error loading quiz:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleStartQuiz = () => {
    setShowIntro(false);
    loadQuiz();
  };
  
  const handleAnswer = (choiceId: string) => {
    const questionId = questions[currentIndex].id;
    setAnswers(prev => ({ ...prev, [questionId]: choiceId }));
    
    // Auto-advance after a short delay
    setTimeout(() => {
      if (currentIndex < questions.length - 1) {
        setCurrentIndex(prev => prev + 1);
      }
    }, 300);
  };
  
  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await api.post('/quiz/submit', { answers });
      setResults(response.data);
      setShowResults(true);
    } catch (error) {
      console.error('Error submitting quiz:', error);
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const handleSkip = async () => {
    try {
      await api.post('/quiz/skip');
      router.replace('/game');
    } catch (error) {
      console.error('Error skipping quiz:', error);
      router.replace('/game');
    }
  };
  
  const handleContinue = async () => {
    // Reload player to get updated stats from quiz
    await loadPlayer();
    router.replace('/game');
  };
  
  // Intro screen
  if (showIntro) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.introContainer}>
          <View style={styles.introIconContainer}>
            <Ionicons name="analytics" size={80} color={COLORS.primary} />
          </View>
          
          <Text style={styles.introTitle}>Soft Skills Scan</Text>
          
          <Text style={styles.introDescription}>
            Avant de commencer ton aventure, faisons un rapide scan de tes compétences comportementales actuelles.
          </Text>
          
          <View style={styles.introFeatures}>
            <View style={styles.introFeatureRow}>
              <View style={styles.introFeatureIcon}>
                <Ionicons name="help-circle" size={24} color={COLORS.primary} />
              </View>
              <Text style={styles.introFeatureText}>10 questions rapides</Text>
            </View>
            
            <View style={styles.introFeatureRow}>
              <View style={styles.introFeatureIcon}>
                <Ionicons name="time" size={24} color={COLORS.primary} />
              </View>
              <Text style={styles.introFeatureText}>Environ 2 minutes</Text>
            </View>
            
            <View style={styles.introFeatureRow}>
              <View style={styles.introFeatureIcon}>
                <Ionicons name="bar-chart" size={24} color={COLORS.primary} />
              </View>
              <Text style={styles.introFeatureText}>Découvre ton profil personnalisé</Text>
            </View>
          </View>
          
          <Text style={styles.introNote}>
            Ce scan nous permettra de personnaliser ton expérience et de suivre ta progression tout au long du jeu.
          </Text>
          
          <TouchableOpacity style={styles.introStartButton} onPress={handleStartQuiz}>
            <Text style={styles.introStartButtonText}>Commencer le scan</Text>
            <Ionicons name="arrow-forward" size={20} color={COLORS.white} />
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.introSkipButton} onPress={handleSkip}>
            <Text style={styles.introSkipButtonText}>Passer cette étape</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }
  
  if (isLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Chargement du quiz...</Text>
        </View>
      </SafeAreaView>
    );
  }
  
  // Results screen
  if (showResults && results) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.resultsContainer}>
          <View style={styles.resultsHeader}>
            <Ionicons name="analytics" size={50} color={COLORS.primary} />
            <Text style={styles.resultsTitle}>Ton Profil Soft Skills</Text>
            <Text style={styles.resultsSubtitle}>Basé sur tes réponses au quiz</Text>
          </View>
          
          {/* Radar Chart */}
          <View style={styles.chartContainer}>
            <RadarChart data={results.results} size={280} />
          </View>
          
          {/* Top 3 Skills */}
          <View style={styles.topSkillsSection}>
            <Text style={styles.sectionTitle}>Tes points forts</Text>
            {results.top_skills?.map((skill: QuizResult, index: number) => (
              <View key={skill.skill} style={styles.topSkillRow}>
                <View style={styles.topSkillRank}>
                  <Text style={styles.topSkillRankText}>{index + 1}</Text>
                </View>
                <View style={styles.topSkillInfo}>
                  <Text style={styles.topSkillName}>
                    {skill.skill.charAt(0).toUpperCase() + skill.skill.slice(1)}
                  </Text>
                  <Text style={styles.topSkillLevel}>{skill.emoji} {skill.level}</Text>
                </View>
                <Text style={styles.topSkillScore}>{skill.score} pts</Text>
              </View>
            ))}
          </View>
          
          {/* All Skills */}
          <View style={styles.allSkillsSection}>
            <Text style={styles.sectionTitle}>Toutes tes compétences</Text>
            {Object.entries(results.results).map(([skill, data]: [string, any]) => (
              <View key={skill} style={styles.skillRow}>
                <Text style={styles.skillName}>
                  {skill.charAt(0).toUpperCase() + skill.slice(1)}
                </Text>
                <View style={styles.skillBarContainer}>
                  <View style={[styles.skillBar, { width: `${(data.score / 20) * 100}%` }]} />
                </View>
                <Text style={styles.skillEmoji}>{data.emoji}</Text>
              </View>
            ))}
          </View>
          
          {/* Legend */}
          <View style={styles.legendSection}>
            <Text style={styles.legendTitle}>Légende</Text>
            <View style={styles.legendRow}>
              <Text style={styles.legendItem}>🔴 À développer (0-6)</Text>
              <Text style={styles.legendItem}>🟡 Fonctionnelle (8-12)</Text>
            </View>
            <View style={styles.legendRow}>
              <Text style={styles.legendItem}>🟢 Forte (14-16)</Text>
              <Text style={styles.legendItem}>⭐ Dominante (18+)</Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.continueButton} onPress={handleContinue}>
            <Text style={styles.continueButtonText}>Commencer l'aventure</Text>
            <Ionicons name="arrow-forward" size={20} color={COLORS.dark} />
          </TouchableOpacity>
        </ScrollView>
      </SafeAreaView>
    );
  }
  
  // Quiz questions screen
  const currentQuestion = questions[currentIndex];
  const progress = ((currentIndex + 1) / questions.length) * 100;
  const isLastQuestion = currentIndex === questions.length - 1;
  const currentAnswer = answers[currentQuestion?.id];
  
  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.skipButton} onPress={handleSkip}>
          <Text style={styles.skipButtonText}>Passer</Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>
      
      {/* Progress */}
      <View style={styles.progressSection}>
        <Text style={styles.progressText}>Question {currentIndex + 1}/{questions.length}</Text>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${progress}%` }]} />
        </View>
      </View>
      
      {/* Question */}
      <View style={styles.questionSection}>
        <Text style={styles.questionText}>{currentQuestion?.text}</Text>
      </View>
      
      {/* Choices */}
      <ScrollView style={styles.choicesSection}>
        {currentQuestion?.choices.map((choice) => (
          <TouchableOpacity
            key={choice.id}
            style={[
              styles.choiceButton,
              currentAnswer === choice.id && styles.choiceButtonSelected
            ]}
            onPress={() => handleAnswer(choice.id)}
          >
            <View style={[
              styles.choiceIndicator,
              currentAnswer === choice.id && styles.choiceIndicatorSelected
            ]}>
              <Text style={[
                styles.choiceIndicatorText,
                currentAnswer === choice.id && styles.choiceIndicatorTextSelected
              ]}>
                {choice.id}
              </Text>
            </View>
            <Text style={[
              styles.choiceText,
              currentAnswer === choice.id && styles.choiceTextSelected
            ]}>
              {choice.text}
            </Text>
            {currentAnswer === choice.id && (
              <Ionicons name="checkmark-circle" size={24} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
      
      {/* Navigation */}
      <View style={styles.navigationSection}>
        <TouchableOpacity
          style={[styles.navButton, currentIndex === 0 && styles.navButtonDisabled]}
          onPress={() => setCurrentIndex(prev => Math.max(0, prev - 1))}
          disabled={currentIndex === 0}
        >
          <Ionicons name="arrow-back" size={20} color={currentIndex === 0 ? '#666' : '#fff'} />
          <Text style={[styles.navButtonText, currentIndex === 0 && styles.navButtonTextDisabled]}>
            Précédent
          </Text>
        </TouchableOpacity>
        
        {isLastQuestion ? (
          <TouchableOpacity
            style={[styles.submitButton, !currentAnswer && styles.submitButtonDisabled]}
            onPress={handleSubmit}
            disabled={!currentAnswer || isSubmitting}
          >
            {isSubmitting ? (
              <ActivityIndicator size="small" color={COLORS.dark} />
            ) : (
              <>
                <Text style={styles.submitButtonText}>Résultats</Text>
                <Ionicons name="analytics" size={20} color={COLORS.dark} />
              </>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.navButton, styles.navButtonNext, !currentAnswer && styles.navButtonDisabled]}
            onPress={() => setCurrentIndex(prev => Math.min(questions.length - 1, prev + 1))}
            disabled={!currentAnswer}
          >
            <Text style={[styles.navButtonText, !currentAnswer && styles.navButtonTextDisabled]}>
              Suivant
            </Text>
            <Ionicons name="arrow-forward" size={20} color={!currentAnswer ? '#666' : '#fff'} />
          </TouchableOpacity>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    marginTop: SPACING.md,
    fontSize: FONTS.sizes.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    padding: SPACING.md,
  },
  skipButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  skipButtonText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
  },
  progressSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.lg,
  },
  progressText: {
    color: COLORS.textSecondary,
    fontSize: FONTS.sizes.sm,
    marginBottom: SPACING.xs,
  },
  progressBarContainer: {
    height: 6,
    backgroundColor: '#2a2a2a',
    borderRadius: 3,
  },
  progressBar: {
    height: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: 3,
  },
  questionSection: {
    paddingHorizontal: SPACING.lg,
    marginBottom: SPACING.xl,
  },
  questionText: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.xl,
    color: '#fff',
    lineHeight: 32,
  },
  choicesSection: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
  choiceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  choiceButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(255, 215, 0, 0.1)',
  },
  choiceIndicator: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#2a2a2a',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  choiceIndicatorSelected: {
    backgroundColor: COLORS.primary,
  },
  choiceIndicatorText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.sm,
    color: '#888',
  },
  choiceIndicatorTextSelected: {
    color: COLORS.dark,
  },
  choiceText: {
    flex: 1,
    fontSize: FONTS.sizes.md,
    color: '#ccc',
    lineHeight: 22,
  },
  choiceTextSelected: {
    color: '#fff',
  },
  navigationSection: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    gap: 8,
  },
  navButtonNext: {
    backgroundColor: '#333',
  },
  navButtonDisabled: {
    opacity: 0.5,
  },
  navButtonText: {
    color: '#fff',
    fontSize: FONTS.sizes.md,
    fontFamily: 'Montserrat_600SemiBold',
  },
  navButtonTextDisabled: {
    color: '#666',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.lg,
    borderRadius: 12,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    color: COLORS.dark,
    fontSize: FONTS.sizes.md,
    fontFamily: 'Montserrat_700Bold',
  },
  // Results styles
  resultsContainer: {
    padding: SPACING.lg,
  },
  resultsHeader: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  resultsTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.xxl,
    color: '#fff',
    marginTop: SPACING.md,
  },
  resultsSubtitle: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
  },
  chartContainer: {
    alignItems: 'center',
    marginVertical: SPACING.lg,
  },
  topSkillsSection: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.lg,
    color: '#fff',
    marginBottom: SPACING.md,
  },
  topSkillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  topSkillRank: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  topSkillRankText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  topSkillInfo: {
    flex: 1,
  },
  topSkillName: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.md,
    color: '#fff',
  },
  topSkillLevel: {
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
  topSkillScore: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.lg,
    color: COLORS.primary,
  },
  allSkillsSection: {
    marginBottom: SPACING.lg,
  },
  skillRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  skillName: {
    width: 85,
    fontSize: FONTS.sizes.xs,
    color: '#ccc',
  },
  skillBarContainer: {
    flex: 1,
    height: 8,
    backgroundColor: '#2a2a2a',
    borderRadius: 4,
    marginHorizontal: SPACING.xs,
  },
  skillBar: {
    height: '100%',
    backgroundColor: '#FF6B00',
    borderRadius: 4,
  },
  skillEmoji: {
    fontSize: 16,
    width: 24,
    textAlign: 'center',
  },
  legendSection: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: SPACING.md,
    marginBottom: SPACING.xl,
  },
  legendTitle: {
    fontFamily: 'Montserrat_600SemiBold',
    fontSize: FONTS.sizes.sm,
    color: '#888',
    marginBottom: SPACING.sm,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  legendItem: {
    fontSize: FONTS.sizes.xs,
    color: '#888',
  },
  continueButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    borderRadius: 12,
    gap: 8,
  },
  continueButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  
  // Intro Screen Styles
  introContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  introIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255, 107, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  introTitle: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: 24,
    color: COLORS.white,
    marginBottom: SPACING.sm,
    textAlign: 'center',
  },
  introDescription: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.lg,
    lineHeight: 20,
  },
  introFeatures: {
    width: '100%',
    marginBottom: SPACING.lg,
  },
  introFeatureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    padding: SPACING.sm,
    borderRadius: 10,
    marginBottom: SPACING.xs,
  },
  introFeatureIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 107, 0, 0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.sm,
  },
  introFeatureText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.sm,
    color: COLORS.white,
  },
  introNote: {
    fontFamily: 'Montserrat_400Regular',
    fontSize: 12,
    color: '#888',
    textAlign: 'center',
    marginBottom: SPACING.md,
    lineHeight: 18,
  },
  introStartButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.xl,
    borderRadius: 30,
    gap: SPACING.sm,
    width: '100%',
    marginBottom: SPACING.sm,
  },
  introStartButtonText: {
    fontFamily: 'Montserrat_700Bold',
    fontSize: FONTS.sizes.md,
    color: COLORS.dark,
  },
  introSkipButton: {
    paddingVertical: SPACING.sm,
  },
  introSkipButtonText: {
    fontFamily: 'Montserrat_500Medium',
    fontSize: FONTS.sizes.sm,
    color: COLORS.textSecondary,
  },
});
