import { createAction, props } from "@ngrx/store";
import { Song } from "../../../../core/api";

export const loadSongs = createAction('[Songs] Load Songs');

export const loadSongsSuccess = createAction(
    '[Songs] Load Songs Success',
    props<{ songs: Song[] }>()
);

export const loadSongsFailure = createAction(
    '[Songs] Load Songs Failure',
    props<{ error: string }>()
);
