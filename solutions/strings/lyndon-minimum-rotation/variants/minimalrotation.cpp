// Problem: Minimal Rotation (variant: two-pointer minimum rotation)
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1110
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/lyndon-minimum-rotation/minimalrotation/
// Idea: keep two candidate starts i < j (or j < i) and the length k of their common prefix, reading
// s[(i + k) % n] and s[(j + k) % n]. On a mismatch where the letter at i is larger, no start in
// i..i+k can be the answer (each is beaten by the matching start in j..j+k), so i jumps to i + k + 1;
// symmetrically for j. Keep i != j. When one start passes n-1 or k reaches n, min(i, j) is the
// smallest start of the minimal rotation. O(n) time: i + j + k grows by at least 1 per step and
// stays below 3n. Same as min_rotation_two_pointer in templates/strings/lyndon.cpp.

#include <algorithm>
#include <iostream>
#include <string>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string s;
    cin >> s;
    int n = static_cast<int>(s.size());
    int i = 0, j = 1, k = 0;
    while (i < n && j < n && k < n) {
        char a = s[(i + k) % n], b = s[(j + k) % n];
        if (a == b) {
            ++k;
            continue;
        }
        if (a > b) i += k + 1;
        else j += k + 1;
        if (i == j) ++j;
        k = 0;
    }
    int start = min(i, j);
    cout << s.substr(start) << s.substr(0, start) << '\n';
    return 0;
}
