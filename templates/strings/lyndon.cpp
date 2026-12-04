// Template: Lyndon factorization (Duval) and the minimal cyclic rotation
// Signal: "split s into non-increasing Lyndon words", "lexicographically smallest rotation / cyclic shift",
//         "canonical form of a necklace", "smallest suffix", "is s a Lyndon word".
// Assumes: 0-based std::string, half-open pieces s[a, b); characters compared with plain '<' on char (signed
//          on most compilers; fine for ASCII letters, cast to unsigned char for arbitrary bytes).
//          lyndon_factorization returns the cut positions 0 = a_0 < a_1 < ... < a_k = n (the Library Checker
//          output); min_rotation returns the SMALLEST start index of the smallest rotation.
// Exposes: lyndon_factorization(s), min_rotation(s), min_rotation_two_pointer(s), is_lyndon(s).
// Complexity: O(n) time; Duval makes fewer than 2n character comparisons (fewer than 4n on s + s),
//             O(1) extra memory besides the output; the two-pointer method makes at most 3n.
// Main trap: forgetting the second loop "while (i <= k)" that emits every copy of a repeated factor;
//            in the two-pointer method, the step "if (i == j) ++j" and the stop at k == n (equal letters).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/strings/lyndon-minimum-rotation/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/strings/lyndon-minimum-rotation/lyndonfactorization/

#include <iostream>
#include <string>
#include <vector>

using namespace std;

// Duval: s = s1 s2 s3, s1 factored; s2 = s[i, j) = w^t w' with w Lyndon of length j - k, w' a proper prefix of w.
vector<int> lyndon_factorization(const string &s) {
    int n = static_cast<int>(s.size());
    vector<int> cut = {0};
    int i = 0;
    while (i < n) {
        int j = i + 1, k = i;  // s[k] is the letter s[j] must match to keep the period j - k
        while (j < n && s[k] <= s[j]) {
            if (s[k] < s[j]) k = i;  // s[i, j] is one Lyndon word now
            else ++k;                // same letter: the period j - k continues
            ++j;
        }
        while (i <= k) {  // emit the t copies of w, each of length j - k
            i += j - k;
            cut.push_back(i);
        }
    }
    return cut;
}

// Duval on s + s (indices mod n, no copy): the smallest rotation starts at the last block start below n.
int min_rotation(const string &s) {
    int n = static_cast<int>(s.size());
    int i = 0, ans = 0;
    while (i < n) {
        ans = i;
        int j = i + 1, k = i;
        while (j < 2 * n && s[k % n] <= s[j % n]) {
            if (s[k % n] < s[j % n]) k = i;
            else ++k;
            ++j;
        }
        while (i <= k) i += j - k;
    }
    return ans;
}

// The two-pointer "minimal representation": candidates i < j, k = length of the common part.
int min_rotation_two_pointer(const string &s) {
    int n = static_cast<int>(s.size());
    int i = 0, j = 1, k = 0;
    while (i < n && j < n && k < n) {
        char a = s[(i + k) % n], b = s[(j + k) % n];
        if (a == b) { ++k; continue; }
        if (a > b) i += k + 1;  // no rotation starting in [i, i + k] can be the smallest
        else j += k + 1;
        if (i == j) ++j;
        k = 0;
    }
    return min(i, j);
}

// s is a Lyndon word iff Duval returns one factor.
bool is_lyndon(const string &s) {
    return !s.empty() && lyndon_factorization(s).size() == 2;
}

int main() {
    string s = "babaabaab";
    for (int c : lyndon_factorization(s)) cout << c << ' ';  // 0 1 3 6 9: b | ab | aab | aab
    cout << '\n';
    string t = "acab";
    int r = min_rotation(t);
    cout << t.substr(r) + t.substr(0, r) << '\n';  // abac
    return 0;
}
