// Checker for CSES 1755 Palindrome Reorder: any palindrome with the same letters is accepted.
// Usage: ./check <input> <solution-output> <brute-output>   exit code 0 = accepted.
// Whether a palindrome exists is decided from the input (at most one odd count), so an empty <brute-output>
// (max tests) is fine; when the brute force did answer, its verdict must agree too.
#include <algorithm>
#include <fstream>
#include <iostream>
#include <string>
using namespace std;

int reject(const string &why) {
    cout << "rejected: " << why << '\n';
    return 1;
}

int main(int argc, char **argv) {
    if (argc < 4) return reject("usage: check <input> <solution-output> <brute-output>");
    ifstream in(argv[1]), sol(argv[2]), brute(argv[3]);
    string s, got, expected, extra;
    in >> s;
    sort(s.begin(), s.end());
    int odd = 0;
    for (char c = 'A'; c <= 'Z'; ++c) odd += count(s.begin(), s.end(), c) % 2;
    bool exists = odd <= 1;
    getline(brute, expected);
    if (!expected.empty() && (expected == "NO SOLUTION") == exists) return reject("the brute force disagrees on whether a palindrome exists");
    getline(sol, got);
    while (!got.empty() && isspace((unsigned char)got.back())) got.pop_back();
    if (sol >> extra) return reject("extra output");
    if (!exists) return got == "NO SOLUTION" ? 0 : reject("no palindrome exists, NO SOLUTION expected");
    string t = got;
    reverse(t.begin(), t.end());
    if (t != got) return reject("not a palindrome");
    sort(t.begin(), t.end());
    if (t != s) return reject("the letters are not the letters of the input");
    return 0;
}
