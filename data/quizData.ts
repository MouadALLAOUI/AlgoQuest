export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const levelQuizzes: Record<string, QuizQuestion[]> = {
  '1': [
    {
      question: "Que fait l'instruction `Ecrire(42)` ?",
      options: ["Elle lit la valeur 42", "Elle affiche 42 à l'écran", "Elle ajoute 42 à une variable", "Elle efface 42"],
      correctIndex: 1,
      explanation: "`Ecrire()` permet d'afficher une valeur à l'écran."
    },
    {
      question: "Quel mot-clé utilise-t-on pour commencer un programme ?",
      options: ["Début", "Algorithme", "Programme", "Start"],
      correctIndex: 0,
      explanation: "Après les déclarations, on écrit `Début` pour lancer l'exécution."
    },
  ],
  '2': [
    {
      question: "Dans `Variable note en Nombre`, que signifie `Nombre` ?",
      options: ["Que la variable s'appelle Nombre", "Que la variable contient un nombre entier ou décimal", "Que la variable est optionnelle", "Que la variable peut changer de type"],
      correctIndex: 1,
      explanation: "Le type `Nombre` signifie que la variable ne peut contenir que des valeurs numériques."
    },
    {
      question: "Quelle instruction permet de stocker 5 dans la variable x ?",
      options: ["x = 5", "x <- 5", "x : 5", "5 -> x"],
      correctIndex: 1,
      explanation: "En algorithmique, l'affectation se fait avec `<-` : on met la valeur de droite dans la variable de gauche."
    },
  ],
};

export function getQuizForLevel(levelId: string): QuizQuestion[] | null {
  return levelQuizzes[levelId] || null;
}
