// Template: Sprague-Grundy values for one subtraction set, then the xor of independent heaps
// Signal: impartial normal-play game (same moves for both players, no move = you lose) on heaps that each follow
//         one fixed move set; a position is several heaps played together.
// Assumes: a heap is a non-negative integer x; the table is indexed by the value itself: grundy[x] for x = 0..max_state;
//          every move is a positive integer s (take s from one heap, allowed when s <= x); heaps are independent.
// Exposes: compute_grundy_subtract_set(max_state, moves) and first_player_wins_sum(heaps, grundy).
// Complexity: O(max_state * |moves|) time and O(max_state + |moves|) memory to precompute, then O(number of heaps) per position.
// Main trap: using this on score games, misere play, or tasks where the components are not independent.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/game-theory/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/game-theory/snim/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<int> compute_grundy_subtract_set(int max_state, vector<int> moves) {
    sort(moves.begin(), moves.end());
    moves.erase(unique(moves.begin(), moves.end()), moves.end());

    vector<int> grundy(max_state + 1, 0);  // grundy[0] = mex{} = 0
    // mex of at most |moves| values is at most |moves|, so larger values never matter.
    vector<int> seen((int)moves.size() + 1, -1);  // seen[g] == x: value g is reachable from x

    for (int x = 1; x <= max_state; ++x) {
        for (int s : moves) {
            if (s > x) break;
            int g = grundy[x - s];
            if (g < (int)seen.size()) seen[g] = x;
        }
        int mex = 0;
        while (seen[mex] == x) ++mex;
        grundy[x] = mex;
    }
    return grundy;
}

bool first_player_wins_sum(const vector<int>& heaps, const vector<int>& grundy) {
    int xorsum = 0;
    for (int h : heaps) xorsum ^= grundy[h];
    return xorsum != 0;  // 0 = losing for the player to move (P-position)
}

int main() {
    vector<int> grundy = compute_grundy_subtract_set(12, {2, 5});
    for (int x = 0; x <= 12; ++x) cout << grundy[x] << (x < 12 ? ' ' : '\n');  // 0 0 1 1 0 2 1 0 0 1 1 0 2
    cout << (first_player_wins_sum({2, 4, 7}, grundy) ? 'W' : 'L') << '\n';     // 1 ^ 0 ^ 0 = 1: W
    cout << (first_player_wins_sum({5, 12}, grundy) ? 'W' : 'L') << '\n';       // 2 ^ 2 = 0: L
    return 0;
}
