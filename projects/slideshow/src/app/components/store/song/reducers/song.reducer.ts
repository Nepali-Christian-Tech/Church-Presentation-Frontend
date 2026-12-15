import { createEntityAdapter, EntityState } from "@ngrx/entity";
import { createReducer, on } from "@ngrx/store";
import { Song } from "../../../../core/api";
import * as DataActions from '../actions/song.action';

export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface SongState extends EntityState<Song> {
    status: LoadStatus;
    error: string | null;
}

export const adaptor = createEntityAdapter<Song>();

export const initialState: SongState = adaptor.getInitialState({
    status: 'idle' as LoadStatus,
    error: null,
});

export const songReducer = createReducer(
    initialState,
    on(DataActions.loadSongs, (state) => ({ ...state, status: 'loading' as const, error: null })),
    on(DataActions.loadSongsSuccess, (state, { songs }) => adaptor.setAll(songs, { ...state, status: 'loaded' as const })),
    on(DataActions.loadSongsFailure, (state, { error }) => ({ ...state, status: 'error' as const, error })),
);

export const {
    selectAll: selectAllSongs,
    selectEntities: selectSongEntities,
    selectIds: selectSongId,
    selectTotal: selectTotalSongs
} = adaptor.getSelectors();
