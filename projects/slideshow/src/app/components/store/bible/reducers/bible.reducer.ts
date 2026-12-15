import { createEntityAdapter, EntityState } from "@ngrx/entity";
import { createReducer, on } from "@ngrx/store";
import { BibleInfo } from "../../../../core/api";
import * as DataActions from '../actions/bible.action';
import { LoadStatus } from "../../song/reducers/song.reducer";

export interface BibleState extends EntityState<BibleInfo> {
    status: LoadStatus;
    error: string | null;
}

export const adaptor = createEntityAdapter<BibleInfo>({
    selectId: (entity) => entity.bookId,
    sortComparer: (a, b) => a.bookId - b.bookId,
});

export const initialState: BibleState = adaptor.getInitialState({
    status: 'idle' as LoadStatus,
    error: null,
});

export const bibleReducer = createReducer(
    initialState,
    on(DataActions.loadBibleInfo, (state) => ({ ...state, status: 'loading' as const, error: null })),
    on(DataActions.loadBibleInfoSuccess, (state, { bibleInfo }) => adaptor.setAll(bibleInfo, { ...state, status: 'loaded' as const })),
    on(DataActions.loadBibleInfoFailure, (state, { error }) => ({ ...state, status: 'error' as const, error })),
);

export const {
    selectAll: selectAllBible,
    selectEntities: selectBibleEntities,
    selectIds: selectBibleId,
    selectTotal: selectTotalBible
} = adaptor.getSelectors();
