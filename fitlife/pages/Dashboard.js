import React, { useState, useEffect } from "react";
import { UserProfile, WeightRecord, WorkoutSession } from "@/entities/all";
import { User } from "@/entities/User";
import StatsCard from "../components/dashboard/StatsCard";
import WaterIntake from "../components/dashboard/WaterIntake";
import TodayWorkout from "../components/dashboard/TodayWorkout";
import { Scale, Target, Droplets, Activity, TrendingDown } from "lucide-react";
import { format } from "date-fns";

export default function Dashboard() {
  const [profile, setProfile] = useState(null);
  const [recentWeight, setRecentWeight] = useState(null);
  const [todayWorkout, setTodayWorkout] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const user = await User.me();
      const profiles = await UserProfile.filter({ created_by: user.email }, '-created_date', 1);
      
      if (profiles.length > 0) {
        setProfile(profiles[0]);
        
        // Get recent weight records
        const weights = await WeightRecord.filter({ created_by: user.email }, '-date', 1);
        if (weights.length > 0) {
          setRecentWeight(weights[0]);
        }
        
        // Get today's workout
        const today = format(new Date(), 'yyyy-MM-dd');
        const workouts = await WorkoutSession.filter({ 
          created_by: user.email, 
          date: today 
        }, '-created_date', 1);
        
        if (workouts.length > 0) {
          setTodayWorkout(workouts[0]);
        }
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    }
    setLoading(false);
  };

  const calculateBMI = (weight, height) => {
    if (!weight || !height) return 0;
    const heightM = height / 100;
    return (weight / (heightM * heightM)).toFixed(1);
  };

  const calculateWaterNeed = (weight, activityLevel) => {
    if (!weight) return 2000;
    let baseWater = weight * 35;
    
    switch (activityLevel) {
      case 'leve':
        baseWater *= 1.1;
        break;
      case 'moderado':
        baseWater *= 1.3;
        break;
      case 'intenso':
        baseWater *= 1.5;
        break;
    }
    
    return Math.round(baseWater);
  };

  const getWeightLoss = () => {
    if (!profile || !recentWeight) return 0;
    return (profile.initial_weight - recentWeight.weight).toFixed(1);
  };

  const getBMICategory = (bmi) => {
    if (bmi < 18.5) return { text: "Abaixo do peso", color: "text-blue-600" };
    if (bmi < 25) return { text: "Peso normal", color: "text-green-600" };
    if (bmi < 30) return { text: "Sobrepeso", color: "text-yellow-600" };
    return { text: "Obesidade", color: "text-red-600" };
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded-lg w-64 mb-6"></div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-6">
              {Array(4).fill(0).map((_, i) => (
                <div key={i} className="h-32 bg-gray-200 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-6">
        <div className="max-w-4xl mx-auto text-center mt-20">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="w-20 h-20 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full mx-auto mb-6 flex items-center justify-center">
              <Scale className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">Bem-vindo ao FitLife!</h1>
            <p className="text-gray-600 mb-6">
              Para começar sua jornada de emagrecimento, vamos configurar seu perfil.
            </p>
            <a href="/Profile" className="inline-block bg-gradient-to-r from-blue-600 to-purple-600 text-white px-6 py-3 rounded-xl font-medium hover:shadow-lg transition-all duration-300">
              Configurar Perfil
            </a>
          </div>
        </div>
      </div>
    );
  }

  const currentWeight = recentWeight?.weight || profile.current_weight;
  const bmi = calculateBMI(currentWeight, profile.height);
  const bmiCategory = getBMICategory(parseFloat(bmi));
  const waterNeed = calculateWaterNeed(currentWeight, profile.activity_level);
  const weightLoss = getWeightLoss();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent mb-2">
            Olá! Como você está hoje? 💪
          </h1>
          <p className="text-gray-600">
            Aqui está seu resumo diário para manter o foco nos seus objetivos.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4 mb-8">
          <StatsCard
            title="Peso Atual"
            value={currentWeight}
            unit="kg"
            icon={Scale}
            bgGradient="from-blue-400 to-blue-600"
            iconColor="bg-blue-500"
            trend={weightLoss > 0 ? 'down' : 'up'}
            trendValue={weightLoss > 0 ? `-${weightLoss}kg` : ''}
          />
          
          <StatsCard
            title="IMC"
            value={bmi}
            unit={bmiCategory.text}
            icon={Activity}
            bgGradient="from-green-400 to-green-600"
            iconColor="bg-green-500"
          />
          
          <StatsCard
            title="Meta de Peso"
            value={profile.goal_weight}
            unit="kg"
            icon={Target}
            bgGradient="from-purple-400 to-purple-600"
            iconColor="bg-purple-500"
            trend="down"
            trendValue={`${(currentWeight - profile.goal_weight).toFixed(1)}kg restantes`}
          />
          
          <StatsCard
            title="Emagrecimento"
            value={weightLoss}
            unit="kg perdidos"
            icon={TrendingDown}
            bgGradient="from-pink-400 to-pink-600"
            iconColor="bg-pink-500"
            trend="down"
            trendValue="Parabéns!"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-2 mb-8">
          <WaterIntake recommendedAmount={waterNeed} />
          <TodayWorkout workout={todayWorkout} />
        </div>

        <div className="bg-white rounded-2xl shadow-lg p-6 border-0">
          <h3 className="text-lg font-semibold mb-4 text-gray-800">💡 Dica do Dia</h3>
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 p-4 rounded-xl">
            <p className="text-gray-700">
              <strong>Lembre-se:</strong> A consistência é mais importante que a perfeição. 
              Cada pequeno passo te aproxima do seu objetivo! 🌟
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}