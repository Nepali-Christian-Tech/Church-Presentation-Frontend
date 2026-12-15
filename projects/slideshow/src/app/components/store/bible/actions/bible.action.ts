import { createAction, props } from "@ngrx/store";
import { BibleInfo } from "../../../../core/api";

export const loadBibleInfo = createAction('[Bible] Load Bible Info');

export const loadBibleInfoSuccess = createAction(
    '[Bible] Load Bible Info Success',
    props<{ bibleInfo: BibleInfo[] }>()
);

export const loadBibleInfoFailure = createAction(
    '[Bible] Load Bible Failure',
    props<{ error: string }>()
);
