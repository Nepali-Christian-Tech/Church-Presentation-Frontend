import { createFeatureSelector, createSelector } from "@ngrx/store";
import { BibleState, selectAllBible } from "../reducers/bible.reducer";

export const selectBibleState = createFeatureSelector<BibleState>('bible');

export const selectAllBibleInfo = createSelector(selectBibleState, selectAllBible);

export const selectBibleStatus = createSelector(selectBibleState, (state) => state.status);
