import {
  useCompletedExercises,
  useHistoricalProgram,
  useProgram,
  useMe,
} from "@strengthbase/api-client";
import { RouteProp, useRoute } from "@react-navigation/native";
import { Program as ProgramModel } from "@strengthbase/shared";
import { LogoSpinner } from "../components/LogoSpinner";
import type { TabParamList } from "../RootNavigator/types";
import { ProgramNavigator } from "./ProgramNavigator/ProgramNavigator";
import { emptyProgram } from "./emptyProgram";
import { TemplateProvider } from "./TemplateProvider";
import { templateFromProgram } from "./templateFromProgram";

// When a program has no primary gym yet, default it (and the editing
// rotation's sessions and exercises) to the user's first saved gym. Applied
// when the template is built, so the default is part of the editor's baseline
// and doesn't count as an unsaved change.
const withDefaultGym = (
  program: ProgramModel,
  gyms: string[] | undefined,
  rotationIdx: number,
): ProgramModel => {
  const gym = gyms?.[0];
  if (program.primaryGym !== undefined || !gym) return program;

  return {
    ...program,
    primaryGym: gym,
    rotations: program.rotations.map((rotation, rIdx) =>
      rIdx === rotationIdx
        ? rotation.map((session) => ({
            ...session,
            gym,
            exercises: session.exercises.map((exercise) => ({
              ...exercise,
              gym,
            })),
          }))
        : rotation,
    ),
  };
};

export const Program = () => {
  const { params } = useRoute<RouteProp<TabParamList, "Program">>();
  const duplicateFromId = params?.duplicateFrom;
  const { data: curUser } = useMe();
  const { isLoading: curProgramLoading, data: curProgram } = useProgram();
  const { data: completedExercises, isLoading: completedExercisesLoading } =
    useCompletedExercises();
  const { data: sourceProgram } = useHistoricalProgram(duplicateFromId);

  if (!curUser) return <LogoSpinner />;

  const editingActiveProgram = !!curUser.curProgram;

  if (editingActiveProgram && (curProgramLoading || !curProgram)) {
    return <LogoSpinner />;
  } else if (
    duplicateFromId &&
    (!sourceProgram || completedExercisesLoading || !completedExercises)
  ) {
    return <LogoSpinner />;
  }

  const initialRotationIdx = editingActiveProgram
    ? (curProgram!.curRotationIdx ?? 0)
    : 0;
  const initialTemplate = withDefaultGym(
    editingActiveProgram
      ? curProgram!
      : duplicateFromId
        ? templateFromProgram(sourceProgram!, completedExercises!)
        : emptyProgram(curUser.options.defaultUnit),
    curUser.options.gyms,
    initialRotationIdx,
  );

  return (
    <TemplateProvider
      key={`${curUser.curProgram ?? "none"}:${duplicateFromId ?? "default"}`}
      initialTemplate={initialTemplate}
      initialRotationIdx={initialRotationIdx}
    >
      <ProgramNavigator />
    </TemplateProvider>
  );
};
