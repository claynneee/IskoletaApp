import axios from 'axios';
import { OPENROUTER_API_KEY } from '@env';
import { BiometricHistoryResponse } from '@api/healthApi';

const openRouterClient = axios.create({
  baseURL: 'https://openrouter.ai/api/v1',
  headers: {
    'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

export interface HealthObservation {
  title: string;
  description: string;
  category: 'positive' | 'concern' | 'neutral';
}

export interface HealthChallenge {
  id: string;
  title: string;
  description: string;
  targetMetric: 'steps' | 'sleep' | 'heartRate' | 'calories';
  goal: string;
  duration: string;
}

/**
 * Generate 3 key health observations from biometric history
 */
export async function generateBiometricObservations(
  historyData: BiometricHistoryResponse
): Promise<HealthObservation[]> {
  try {
    const { daily, averages, context, period } = historyData;

    // Prepare data summary for AI
    const dataSummary = `
User's 7-day health data summary:
- Period: ${period.startDate} to ${period.endDate}
- Average steps: ${averages.steps} steps/day
- Average sleep: ${averages.sleep} hours/night
- Average heart rate: ${averages.heartRate} bpm (baseline: ${context.baselineHeartRate} bpm)
- Average calories burned: ${averages.calories} kcal/day

Daily breakdown:
${daily.map(day => `${day.date}: ${day.steps} steps, ${day.sleep}hrs sleep, ${day.heartRate} bpm, ${day.calories} kcal`).join('\n')}

Data completeness: ${context.daysWithData.steps} days with step data, ${context.daysWithData.sleep} days with sleep data.
    `.trim();

    const prompt = `You are a health and fitness coach analyzing a student athlete's biometric data. Based on the following 7-day health summary, provide exactly 3 key observations about their health patterns.

${dataSummary}

For each observation:
1. Make it specific and data-driven
2. Keep it concise (1-2 sentences)
3. Categorize as: "positive" (good habit), "concern" (needs improvement), or "neutral" (informational)

Return ONLY a valid JSON array with exactly 3 objects in this format:
[
  {
    "title": "Brief observation title",
    "description": "Detailed observation with specific data points",
    "category": "positive" or "concern" or "neutral"
  }
]

Do not include any other text, markdown, or explanation. Just the JSON array.`;

    const response = await openRouterClient.post('/chat/completions', {
      model: 'nvidia/llama-3.1-nemotron-70b-instruct',
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 800,
    });

    const aiResponse = response.data.choices[0].message.content.trim();
    
    // Parse JSON response
    let observations: HealthObservation[];
    try {
      // Remove markdown code blocks if present
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      const jsonStr = jsonMatch ? jsonMatch[0] : aiResponse;
      observations = JSON.parse(jsonStr);
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiResponse);
      // Fallback observations
      observations = generateFallbackObservations(historyData);
    }

    // Ensure we have exactly 3 observations
    if (observations.length !== 3) {
      observations = observations.slice(0, 3);
      while (observations.length < 3) {
        observations.push(...generateFallbackObservations(historyData));
      }
      observations = observations.slice(0, 3);
    }

    return observations;
  } catch (error) {
    console.error('Error generating observations:', error);
    // Return fallback observations on error
    return generateFallbackObservations(historyData);
  }
}

/**
 * Generate personalized health challenges based on observations
 */
export async function generateChallenges(
  observations: HealthObservation[],
  historyData: BiometricHistoryResponse
): Promise<HealthChallenge[]> {
  try {
    const { averages } = historyData;

    const observationsSummary = observations
      .map((obs, i) => `${i + 1}. ${obs.title}: ${obs.description} (${obs.category})`)
      .join('\n');

    const prompt = `You are a health and fitness coach creating actionable challenges for a student athlete. Based on these health observations:

${observationsSummary}

Current averages:
- Steps: ${averages.steps}/day
- Sleep: ${averages.sleep} hours/night
- Heart Rate: ${averages.heartRate} bpm
- Calories: ${averages.calories} kcal/day

Create exactly 3 specific, actionable, and achievable challenges to help improve their health. Each challenge should address one of the concerns or build on positive habits.

Return ONLY a valid JSON array with exactly 3 objects in this format:
[
  {
    "title": "Challenge name (short and motivating)",
    "description": "What to do and why (1-2 sentences)",
    "targetMetric": "steps" or "sleep" or "heartRate" or "calories",
    "goal": "Specific measurable goal (e.g., '10,000 steps daily')",
    "duration": "Challenge duration (e.g., 'Next 7 days')"
  }
]

Make challenges realistic and motivating. Do not include any other text. Just the JSON array.`;

    const response = await openRouterClient.post('/chat/completions', {
      model: 'nvidia/llama-3.1-nemotron-70b-instruct',
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      temperature: 0.8,
      max_tokens: 1000,
    });

    const aiResponse = response.data.choices[0].message.content.trim();
    
    // Parse JSON response
    let challenges: HealthChallenge[];
    try {
      const jsonMatch = aiResponse.match(/\[[\s\S]*\]/);
      const jsonStr = jsonMatch ? jsonMatch[0] : aiResponse;
      const parsed = JSON.parse(jsonStr);
      
      // Add IDs to challenges
      challenges = parsed.map((challenge: any, index: number) => ({
        ...challenge,
        id: `challenge-${Date.now()}-${index}`,
      }));
    } catch (parseError) {
      console.error('Failed to parse AI challenges:', aiResponse);
      challenges = generateFallbackChallenges(observations, historyData);
    }

    // Ensure we have exactly 3 challenges
    if (challenges.length !== 3) {
      challenges = challenges.slice(0, 3);
      while (challenges.length < 3) {
        challenges.push(...generateFallbackChallenges(observations, historyData));
      }
      challenges = challenges.slice(0, 3);
    }

    return challenges;
  } catch (error) {
    console.error('Error generating challenges:', error);
    return generateFallbackChallenges(observations, historyData);
  }
}

/**
 * Fallback observations when AI fails
 */
function generateFallbackObservations(
  historyData: BiometricHistoryResponse
): HealthObservation[] {
  const { averages, context } = historyData;
  const observations: HealthObservation[] = [];

  // Sleep observation
  if (averages.sleep < 7) {
    observations.push({
      title: 'Sleep Below Recommended',
      description: `Your average sleep of ${averages.sleep} hours is below the recommended 7-9 hours for optimal recovery and performance.`,
      category: 'concern',
    });
  } else if (averages.sleep >= 7 && averages.sleep <= 9) {
    observations.push({
      title: 'Healthy Sleep Pattern',
      description: `Great job! Your average of ${averages.sleep} hours of sleep per night falls within the healthy range.`,
      category: 'positive',
    });
  }

  // Steps observation
  if (averages.steps < 8000) {
    observations.push({
      title: 'Activity Below Target',
      description: `Your average of ${averages.steps} steps per day is below the recommended 8,000-10,000 steps for active individuals.`,
      category: 'concern',
    });
  } else {
    observations.push({
      title: 'Active Lifestyle',
      description: `Excellent! You're averaging ${averages.steps} steps per day, which shows great physical activity levels.`,
      category: 'positive',
    });
  }

  // Heart rate observation
  const hrDiff = Math.abs(averages.heartRate - context.baselineHeartRate);
  if (hrDiff > 10) {
    observations.push({
      title: 'Heart Rate Variation',
      description: `Your average heart rate of ${averages.heartRate} bpm differs from your baseline of ${context.baselineHeartRate} bpm. This could indicate stress or training adaptation.`,
      category: 'neutral',
    });
  } else {
    observations.push({
      title: 'Consistent Heart Rate',
      description: `Your heart rate remains stable around ${averages.heartRate} bpm, close to your baseline of ${context.baselineHeartRate} bpm.`,
      category: 'positive',
    });
  }

  return observations.slice(0, 3);
}

/**
 * Fallback challenges when AI fails
 */
function generateFallbackChallenges(
  observations: HealthObservation[],
  historyData: BiometricHistoryResponse
): HealthChallenge[] {
  const { averages } = historyData;
  const challenges: HealthChallenge[] = [];

  // Challenge based on steps
  if (averages.steps < 10000) {
    challenges.push({
      id: `challenge-${Date.now()}-0`,
      title: '10K Steps Challenge',
      description: 'Reach 10,000 steps daily to boost your cardiovascular health and energy levels.',
      targetMetric: 'steps',
      goal: '10,000 steps per day',
      duration: 'Next 7 days',
    });
  }

  // Challenge based on sleep
  if (averages.sleep < 8) {
    challenges.push({
      id: `challenge-${Date.now()}-1`,
      title: 'Sleep Recovery Challenge',
      description: 'Aim for 8 hours of sleep nightly to enhance recovery and athletic performance.',
      targetMetric: 'sleep',
      goal: '8 hours per night',
      duration: 'Next 7 days',
    });
  }

  // General wellness challenge
  challenges.push({
    id: `challenge-${Date.now()}-2`,
    title: 'Consistency Challenge',
    description: 'Maintain active habits by logging all biometric data daily for better health insights.',
    targetMetric: 'steps',
    goal: 'Daily data sync',
    duration: 'Next 7 days',
  });

  return challenges.slice(0, 3);
}
